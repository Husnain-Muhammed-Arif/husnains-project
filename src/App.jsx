import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { APP_NAME } from './config.js'
import { caseById } from './data/cases.js'
import { injuryById } from './data/injuries.js'
import { armsOf, headsOf, kindOf, LAYERS, modelOf, onArm, PARTS, partById, sideIn, wholeOf } from './data/parts.js'
import { questionById } from './data/organ-questions.js'
import { TOURS } from './data/organ-tours.js'
import { hiddenBeside, kindById, LYMPH_NODES, organById } from './data/organs.js'
import { TWIG_LAYERS } from './data/twigs.js'
import { areasOf, DONE, joined, regionsFor, sideOf } from './data/regions.js'
import { relatedIds } from './data/relations.js'
import { CasesSetup, ExamCase, ExamFind, ExamOrgan, ExamQuestion, ExamResults, ExamSetup } from './exam/Exam.jsx'
import { secretOf } from './exam/mystery.js'
import { ExamMystery } from './exam/Mystery.jsx'
import { answerPotato, begin, boom, endGame, newGame, nextRound, passOn, winnerOf } from './exam/potato.js'
import { PotatoGame, useParty } from './exam/Potato.jsx'
import { answer, finish, next, openClue, score, startSession } from './exam/session.js'
import { scores } from './exam/useScores.js'
import { ExamKinds, Home, IsolateKinds, IsolateList, Regions } from './home/Home.jsx'
import { effectsOf } from './injury/effects.js'
import { InjuryList, InjuryPanel, SignKey } from './injury/Injury.jsx'
import Intro from './intro/Intro.jsx'
import { loadSound, playSound } from './intro/sound.js'
import MyNotes from './notes/MyNotes.jsx'
import { NoteLayer } from './notes/NoteEditor.jsx'
import { setUi, store } from './notes/useNotes.js'
import { backTo, OrganPanel, OrganTour } from './organs/Organ.jsx'
import Search from './search/Search.jsx'
import Settings from './settings/Settings.jsx'
import { settings, useQuality, useSettings } from './settings/useSettings.js'
import { loadNotes } from './study/loadNotes.js'
import Study from './study/Study.jsx'
import { reducedMotion } from './viewer/Backdrop.jsx'
import LayerBar from './viewer/LayerBar.jsx'
import { HAND as HAND_REGION, loadRest } from './viewer/models.js'
import { OPPOSITE } from './viewer/framing.js'
import Viewer from './viewer/Viewer.jsx'
import ViewTools from './viewer/ViewTools.jsx'
import ViewerError from './viewer/ViewerError.jsx'

const START_LAYERS = Object.fromEntries(LAYERS.map((l) => [l.id, l.start]))
const HAND = { side: 'palm', area: 'hand' }
const BEHIND_HOME = { area: 'home', slow: true }
const NONE = new Set()
// The first view of these regions, from the front.
const frontOf = (regions) => ({ side: sideOf(regions), area: areasOf(regions)[0].id })
const FRONT = ['home', 'regions', 'isolate', 'isolate-list', 'exam-kinds', 'notes', 'settings'] // the model turns behind these screens

// Some ligaments sit between bones, and organs behind the ribs. So there the bones are see-through too.
const bonesFor = (layer) => (['ligaments', 'organs'].includes(layer) ? 'faded' : 'shown')

const ALL_HIDDEN = Object.fromEntries(LAYERS.map((l) => [l.id, 'hidden']))
// also: a part from elsewhere that comes next to it.
// Without a part, the student sees it from the side where most of it is.
const viewOf = ({ parts, trim, side }, also) => ({ fit: also && !parts.includes(also) ? [...parts, also] : parts, trim, side: also ? undefined : side })
const startsInside = (organ) => Boolean(organ.inside?.start)
// Does it have vessels or nerves that show their small branches?
const hasTwigs = (organ) => organ.parts.some((id) => TWIG_LAYERS.includes(partById.get(id).layer) && !organ.bare?.includes(id))
// An organ is shown alone, whatever the student's layers are.
const layersOfOrgan = (organ) => ({ ...ALL_HIDDEN, ...Object.fromEntries([...organ.parts, ...(organ.around ?? [])].map((id) => [partById.get(id).layer, 'shown'])) })

// The regions an exam covers. None chosen means all that are finished.
const covered = (places) => (places.length ? joined(places) : DONE)

// Clears the view around one part: only its layer and the bones stay. The rest of the layer is
// see-through, because it could cover a deep part. Only for exams: elsewhere the student decides.
function layersAround(id) {
  const { layer } = partById.get(id) ?? { layer: 'bones' }
  const states = Object.fromEntries(LAYERS.map((l) => [l.id, 'hidden']))
  return { ...states, bones: bonesFor(layer), [layer]: 'faded' }
}

// A Find it exam shows the whole layer, so the student has to look for the part.
function layersToSearch(layer) {
  const states = Object.fromEntries(LAYERS.map((l) => [l.id, 'hidden']))
  return { ...states, bones: bonesFor(layer), [layer]: 'shown' }
}

// Injury mode has its own layers, so the student's stay as they are. works: the layers for "what stops working".
// A selected part in a hidden layer is still shown, on its own.
// faint: layers that are only hinted at, such as the ribs in front of the heart.
function layersForInjury(view, { layers: works, faint = [] }, id) {
  const on = view === 'skin' ? ['skin'] : works
  const layer = partById.get(id)?.layer
  const state = (l) => (faint.includes(l) ? 'faded' : on.includes(l) ? 'shown' : l === layer ? 'only' : 'hidden')
  return Object.fromEntries(LAYERS.map((l) => [l.id, state(l.id)]))
}

// Show related: only this part and the connected ones stand out. A layer the student has hidden
// stays hidden, except for the connected parts in it.
function layersForRelated(layers, ids) {
  const needed = new Set([...ids].map((id) => partById.get(id).layer))
  const state = (id) => (layers[id] !== 'hidden' ? 'faded' : needed.has(id) ? 'only' : 'hidden')
  return Object.fromEntries(LAYERS.map((l) => [l.id, state(l.id)]))
}

export default function App() {
  const [loading, setLoading] = useState('model') // then 'tap', if the browser wants a tap first, then null
  const [loaded, setLoaded] = useState(NONE) // the layers that have arrived
  const [failed, setFailed] = useState(false) // the 3D model could not load
  const [mode, setMode] = useState('home') // home, regions, isolate, isolate-list, exam-kinds, notes, settings, explore, study, organ, setup, cases, exam, injury
  const [regions, setOpenRegions] = useState(HAND_REGION) // what the student has opened: one region, or some that are joined
  const [arm, setArmShown] = useState('left') // the arm the student is busy with. Injuries, cases and topics of the arm open in it
  const [places, setPlaces] = useState([]) // the regions chosen for exams and cases. None: all of them
  const [session, setSession] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [loadedId, setLoadedId] = useState(null) // the part the camera is aimed at, once loaded
  const [foundId, setFoundId] = useState(null) // picked in the search, so it shines through what covers it
  const [layers, setLayers] = useState(START_LAYERS)
  const [twigs, setTwigs] = useState(true) // the small branches
  const [hiddenParts, setHiddenParts] = useState(NONE)
  const [shownId, setShownId] = useState(null) // the missed part or case shown with the results
  const [related, setRelated] = useState(false) // Show related, in the notes
  const [trail, setTrail] = useState([]) // the parts that links in the notes were followed from
  const [peeled, setPeeled] = useState(NONE) // hidden by the student during a Find it question
  const [injuryId, setInjuryId] = useState(null) // null in Injury mode: the list is shown
  const [lastInjury, setLastInjury] = useState(null)
  const [injuryView, setInjuryView] = useState('works') // works: what stops working. skin: what goes numb
  const [examKind, setExamKind] = useState('name') // the exam that was chosen, from exam/kinds.js
  const [examChosen, setExamChosen] = useState({ layers: ['bones'], organs: [], topics: [] })
  const [party, setParty] = useParty() // the players of Hot potato and their lives
  const [rated, setRated] = useState(null) // the exam from exam/kinds.js that is being taken, if its best score is kept
  const [newBest, setNewBest] = useState(false)
  const [stand, setStand] = useState(HAND) // where the student looks from in a Find it exam
  const [foundAt, setFoundAt] = useState(null) // { ref, section }: where the search found the words, so the notes open there
  const [fromNotes, setFromNotes] = useState(null) // the saved note that was opened, or {} for a test of saved parts
  const [topicKind, setTopicKind] = useState('organ') // the list of Isolate mode that is open
  const [lastTopic, setLastTopic] = useState(null)
  const [organId, setOrganId] = useState(null) // the organ or topic that is alone in view, also while an injury or case of it is open
  const [inside, setInside] = useState(false) // See inside
  const [withBones, setWithBones] = useState(false) // Show bones
  const [tour, setTour] = useState(null) // the step of How it works
  const atFront = FRONT.includes(mode)
  // A new object each time, so pressing the same button again resets the camera.
  const [view, setNewView] = useState(BEHIND_HOME)
  // Known at once, also for what comes later in the same tap.
  const armNow = useRef(arm)
  const setArm = (next) => {
    armNow.current = next
    setArmShown(next)
  }
  // With both arms open, the camera goes to this one.
  const setView = (next) => setNewView({ right: armNow.current === 'right', ...next })
  const setRegions = (open) => {
    const arms = armsOf(open)
    if (arms.length === 1) setArm(arms[0])
    setOpenRegions(open)
  }
  // The regions of an injury, case or topic. Those of the arm are named after the left one.
  const sided = (regions) => onArm(regions, armNow.current)
  const tapArm = useCallback((region) => {
    const [tappedArm] = armsOf([region])
    if (tappedArm) setArm(tappedArm)
  }, [])
  // A view of the list areasOf() makes. With both arms open it can be one of the other arm.
  const toArea = (id) => {
    if (armsOf(shownRegions).length === 2 && !['all', 'chest', 'back', 'abdomen', 'pelvis'].includes(id)) setArm(id.startsWith('right ') ? 'right' : 'left')
    return id
  }
  const [stage, setStage] = useState(0) // the layers behind the home screen

  const handleLayer = useCallback((id) => setLoaded((all) => (all.has(id) ? all : new Set([...all, id]))), [])
  // Everything the student needs is fetched behind the loading screen: the model, the notes and the welcome.
  useEffect(() => {
    loadNotes().catch(() => {}) // the notes say so themselves when they cannot load
    if (settings.get().sound) loadSound()
  }, [])
  const started = useRef(false)
  const handleReady = useCallback(async () => {
    if (started.current) return // the graphics were changed later
    started.current = true
    loadRest()
    const { sound } = settings.get()
    await Promise.all([loadNotes().catch(() => {}), sound && loadSound()])
    setLoading(sound && !(await playSound()) ? 'tap' : null)
  }, [])
  const waiting = loading === 'tap'
  // Before the words are drawn, or a very quick tap on them is lost.
  useLayoutEffect(() => {
    if (!waiting) return
    const begin = () => {
      playSound()
      setLoading(null)
    }
    window.addEventListener('click', begin)
    window.addEventListener('keydown', begin)
    return () => {
      window.removeEventListener('click', begin)
      window.removeEventListener('keydown', begin)
    }
  }, [waiting])
  const handleFailed = useCallback(() => {
    started.current = true
    setFailed(true)
    setLoading(null)
  }, [])
  const { turning } = useSettings()
  const quality = useQuality()
  const [sheet, setSheet] = useState('middle') // on a phone: how high the notes are, see study/Sheet.jsx
  const [moving, setMoving] = useState(false) // one finger moves the model, instead of turning it
  const [changed, setChanged] = useState(false) // the student has turned or moved the model
  const handleTouch = useCallback(() => setChanged(true), [])
  useEffect(() => setChanged(false), [view])
  const show = (id, more, open = regions) => {
    setSelectedId(id)
    setView(id ? { ...(quizOrgan && viewOf(quizOrgan, wholeOf(id))), focus: id, ...more } : { ...frontOf(open), ...more })
  }

  // The view of an injury. secret: a mystery that is not solved yet, where the camera must not go to the place itself.
  const lookAtInjury = (id, secret) => {
    const { type, side, area, near, regions: places } = injuryById.get(id)
    setRegions(sided(places))
    const onlySkin = type === 'nerve' && effectsOf(injuryById.get(id)).muscles.size === 0
    setInjuryView(onlySkin ? 'skin' : 'works')
    setSelectedId(null)
    setView({ side, area, near: secret && type === 'nerve' ? undefined : near, clear: true, slow: atFront })
  }

  // kind: also known for a session that has only just begun.
  const showMissed = (id, kind = session.kind) => {
    setShownId(id)
    if (kind === 'mystery') {
      if (id) lookAtInjury(id)
      else show(null)
      return
    }
    const asked = questionById.get(id)
    if (asked) {
      glowInQuiz(asked)
      return
    }
    if (!id && quizOrgan) {
      setSelectedId(null)
      setView(viewOf(quizOrgan))
      return
    }
    const missed = caseById.get(id)
    if (missed) setRegions(sided([missed.region]))
    show(missed?.part ?? id)
  }

  // A question of the organ quiz has been answered: its part glows, with the whole organ in view.
  const glowInQuiz = ({ organ: id, part: answered }) => {
    setRegions(sided(organById.get(id).regions))
    setSelectedId(answered)
    setView({ ...viewOf(organById.get(id), wholeOf(answered)), focus: answered, whole: true })
  }

  // from: where the student looks from in a Find it exam.
  const goTo = (newSession, from = stand) => {
    setSession(newSession)
    // At the end, show the first missed part, if there is one.
    if (newSession.phase === 'done') {
      setNewBest(scores.finished(newSession, rated))
      showMissed(score(newSession).missed[0] ?? null, newSession.kind)
    }
    else if (newSession.kind === 'case') {
      // Only the region of this patient is open, so many regions together never make a phone slow.
      const { region } = caseById.get(newSession.queue[0])
      setRegions(sided([region]))
      show(null, { bare: true }, sided([region]))
    } else if (newSession.kind === 'mystery') lookAtInjury(newSession.queue[0], true)
    else if (newSession.kind === 'organ') {
      const asked = organById.get(questionById.get(newSession.queue[0]).organ)
      setRegions(sided(asked.regions))
      setInside(startsInside(asked))
      setSelectedId(null)
      setView(viewOf(asked))
    }
    else if (newSession.kind === 'name') show(newSession.queue[0])
    else {
      // The camera must not give the answer away. It stays, unless it had moved to a missed part.
      const keep = session?.phase === 'answered' && session.correct
      setSelectedId(null)
      setPeeled(NONE)
      setView({ ...from, load: partById.get(newSession.queue[0]).layer, keep })
    }
  }
  // Hot potato: the next moment of the game.
  const play = (game) => {
    setSession(game)
    if (game.phase === 'done') {
      scores.played(winnerOf(game)?.name ?? null)
      setNewBest(false)
      showMissed(game.missed[0] ?? null, game.kind)
    } else if (game.phase === 'asking') show(game.queue[0], { bare: true })
    else if (game.phase === 'start') show(null, { bare: true })
  }
  const startPotato = (parts, pool) => {
    scores.remember(party.names)
    setMode('exam')
    setRegions(covered(places))
    setSelectedId(null)
    setView({ ...frontOf(covered(places)), bare: true })
    setSession(newGame({ ...party, parts, pool }))
  }
  // asked: the regions to show. A test of saved parts opens only what it needs.
  const start = (parts, count, kind, pool, places) => {
    const own = { mystery: () => sided(parts[0].regions), case: () => sided([parts[0].region]), organ: () => sided(organById.get(parts[0].organ).regions) }[kind]
    const asked = kind === 'organ' ? own() : (places ?? own?.() ?? regionsFor(parts.map((p) => p.id), [], armNow.current))
    setMode('exam')
    setRegions(asked)
    const first = { ...frontOf(asked), bare: true }
    setStand(first)
    goTo(startSession(parts, count, kind, Math.random, pool), first)
  }
  // The regions behind a screen where the student still has to choose: all that are finished, or those chosen for exams.
  const regionsBehind = { setup: covered(places), cases: covered(places), injury: DONE }
  // The screens at the front leave the regions as they are, so these can fade.
  const open = (newMode, newRegions = regionsBehind[newMode] ?? HAND_REGION) => {
    setMode(newMode)
    if (!FRONT.includes(newMode)) setRegions(newRegions)
    setSession(null)
    setRated(null)
    setInjuryId(null)
    setRelated(false)
    setTrail([])
    setSelectedId(null)
    setFromNotes(null)
    setFoundAt(null)
    setOrganId(null)
    setTour(null)
    setUi({ editing: null })
    setMoving(false)
    // From the home screen the camera flies to the hand slowly.
    if (FRONT.includes(newMode)) setView(BEHIND_HOME)
    else setView({ ...frontOf(newRegions), slow: atFront, bare: newMode !== 'explore' })
  }
  // For an exam or cases. The model shows at once what is chosen.
  const choosePlaces = (ids) => {
    setPlaces(ids)
    setRegions(covered(ids))
    setView({ ...frontOf(covered(ids)), bare: true })
  }
  // Every other screen is one step away from the home screen, so the Back button of the browser or phone goes home.
  const leaveHome = (newMode) => {
    if (!history.state?.away) history.pushState({ away: newMode }, '')
    open(newMode)
  }
  const goHome = () => {
    if (history.state?.away) history.back()
    else open('home')
  }
  useEffect(() => {
    // After a refresh the app starts at the home screen again.
    if (history.state?.away) history.replaceState(null, '')
  }, [])
  useEffect(() => {
    const onPop = () => open(history.state?.away ?? 'home')
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  })
  const openInjury = (id) => {
    setInjuryId(id)
    setSheet('middle')
    setLastInjury(id)
    lookAtInjury(id)
  }
  const openTopics = (kind) => {
    setTopicKind(kind)
    open('isolate-list')
  }
  // One organ or other topic alone. partId: a part of it that is selected at once.
  const openOrgan = (id, { partId = null, step = null } = {}) => {
    const organ = organById.get(id)
    open('organ', sided(organ.regions))
    setTopicKind(organ.kind)
    setLastTopic(id)
    setOrganId(id)
    setInside(startsInside(organ))
    setWithBones(false)
    setSheet('middle')
    if (step !== null) showStep(organ, step)
    else {
      setSelectedId(partId)
      setView({ ...viewOf(organ, partId), focus: partId, slow: atFront })
    }
  }
  const showStep = (organ, step) => {
    const { part, also = [], side, close } = TOURS[organ.id].steps[step]
    setTour(step)
    setSelectedId(part)
    // Neighbours of this step must fit too, or only the spot that this step is about.
    setView({ fit: close ?? [...new Set([...organ.parts, ...([...(organ.around ?? []), ...(organ.bones ?? [])].includes(wholeOf(part)) ? [] : [wholeOf(part)]), ...also])], trim: organ.trim, focus: part, whole: true, side, slow: atFront })
  }
  const closeTour = () => {
    setTour(null)
    setSelectedId(null)
    setView(viewOf(organById.get(organId)))
  }
  // A part from the list, a link, or Next. The organ stays alone; a part from elsewhere comes next to it.
  const organPart = (id) => {
    setSelectedId(id)
    setView({ ...viewOf(organById.get(organId), wholeOf(id)), focus: id })
  }
  // From My notes. A part is shown on its own there, so the student's layers stay as they are.
  const openNote = (note) => {
    setFromNotes(note)
    setSheet('middle')
    if (note.on === 'injury') {
      setMode('injury')
      openInjury(note.ref)
    } else if (note.on === 'case') {
      const saved = caseById.get(note.ref)
      start([saved], 1, 'case')
    } else if (note.on === 'question') start([questionById.get(note.ref)], 1, 'organ')
    else if (note.on === 'organ' || note.on === 'tour') {
      openOrgan(note.ref, { step: note.on === 'tour' ? 0 : null })
      setFromNotes(note)
    } else {
      setMode('study')
      setRegions(regionsFor([note.ref], [], armNow.current))
      show(note.ref, { close: true })
    }
  }
  const testMe = (kind, items) => {
    setFromNotes({})
    const layersAsked = new Set(items.map((p) => p.layer))
    start(items, items.length, kind, kind === 'case' || kind === 'organ' ? items : PARTS.filter((p) => layersAsked.has(p.layer)))
  }
  const showInInjury = (id) => {
    if (sheet === 'large') setSheet('middle') // a link in the text: show the hand
    setInjuryView(injury.type === 'nerve' && partById.get(id).layer === 'skin' ? 'skin' : 'works')
    setSelectedId(id)
  }
  const handleAnswer = useCallback((choice) => setSession((s) => answer(s, choice)), [])
  const casePart = session?.kind === 'case' && session.phase !== 'done' ? caseById.get(session.queue[0]).part : null
  const handleCase = useCallback(
    (choice) => {
      setSession((s) => answer(s, choice))
      setSelectedId(casePart)
      setView({ focus: casePart })
    },
    [casePart],
  )

  const handleQuiz = (choice) => {
    setSession(answer(session, choice))
    glowInQuiz(question)
  }

  const handleFound = (choice) => {
    if (session.phase !== 'asking') return
    const answered = answer(session, choice)
    setSession(answered)
    if (answered.correct) setSelectedId(choice)
    else show(session.queue[0], { close: true })
  }
  const lookFrom = (change) => {
    const newStand = { ...stand, ...change }
    setStand(newStand)
    setView({ ...newStand, load: view.load })
  }

  // The question of the organ quiz that is open, or that is shown with the results. Its organ is alone in view.
  const inQuiz = session?.kind === 'organ' && (mode === 'exam' || mode === 'study')
  const quizDone = inQuiz && session.phase === 'done'
  const question = inQuiz ? questionById.get(quizDone ? (shownId ?? session.parts[0].id) : session.queue[0]) : null
  const quizOrgan = question ? organById.get(question.organ) : null
  const quizPart = question?.part
  // The notes were opened from an injury, a case or My notes, and closing them goes back there.
  const visiting = Boolean(injuryId || casePart || quizPart || fromNotes)
  // Keeps the student's layers. Only a hidden layer that holds this part is switched on. On a visit not even
  // that: the part is then shown on its own.
  const reveal = (id, open = regions) => {
    const { layer } = partById.get(id)
    // A part of another region: that region is joined to what is open.
    if (!visiting) setRegions(regionsFor([id], open, armNow.current))
    if (!visiting && layers[layer] === 'hidden') setLayers({ ...layers, [layer]: 'shown' })
    show(id, { close: true })
  }
  // While related parts are shown, the student's layers are left alone, so stopping brings them back.
  const goToPart = (id, withRelated = related, open = regions) => {
    setRelated(withRelated)
    if (withRelated) show(id, { around: [...relatedIds(id)] })
    else reveal(id, open)
  }
  const study = (id) => {
    if (mode !== 'study') setSheet('middle')
    setMode('study')
    setTrail([])
    goToPart(id)
  }
  const followLink = (id) => {
    setTrail([...trail, selectedId])
    goToPart(id)
  }
  // An injury was opened from a mystery that is solved, or from its results.
  const openSolved = (id) => {
    setMode('injury')
    openInjury(id)
  }
  const backToMystery = () => {
    setMode('exam')
    setInjuryId(null)
    lookAtInjury(injuryId)
  }
  const goBack = () => {
    setTrail(trail.slice(0, -1))
    goToPart(trail.at(-1))
  }
  const closeNotes = () => {
    setTrail([])
    // The notes were opened from a case, so go back to it.
    if (casePart) {
      setMode('exam')
      setRelated(false)
      show(casePart)
      return
    }
    if (quizPart) {
      setMode('exam')
      setRelated(false)
      glowInQuiz(question)
      return
    }
    // Or from an injury.
    if (injuryId) {
      const { side, area, near } = injuryById.get(injuryId)
      setMode('injury')
      setRelated(false)
      setView({ side, area, near, clear: true })
      return
    }
    if (fromNotes) {
      open('notes')
      return
    }
    setMode('explore')
    if (related) goToPart(selectedId, false)
  }
  // Tapping beside the model deselects, which also ends Show related.
  // head: the head of the muscle that was tapped. The first tap selects the muscle, the next one this head, and
  // a later one the muscle again. A quick double tap always ends with the head.
  const lastTap = useRef(0)
  // For a selected part the camera chooses the side itself. Turn over must start from that one.
  const sideShown = useRef('palm')
  const select = useCallback((id, head) => {
    const quick = performance.now() - lastTap.current < 500
    lastTap.current = performance.now()
    setSelectedId((old) => (head && wholeOf(old) === id && (old !== head || quick) ? head : id))
    // In Injury mode the panel says whether this part still works.
    if (id) setSheet((s) => (s === 'small' ? 'middle' : s))
    if (!id) setRelated(false)
  }, [])
  // From the search: also brings back this part if it was hidden on its own.
  const bringBack = (id) => {
    setFoundId(id)
    const kept = [...hiddenParts].filter((p) => p !== id && p !== wholeOf(id) && wholeOf(p) !== id)
    if (kept.length < hiddenParts.size) setHiddenParts(new Set(kept))
  }
  // side: the arm the student asked for by name, as in "right humerus".
  const pick = (id, side) => {
    bringBack(id)
    setTrail([])
    const inArm = side && armsOf(partById.get(id).regions).length > 0
    if (inArm) setArm(side)
    goToPart(id, related, inArm ? joined(regions, regionsFor([id], onArm(regions, side), side).filter((r) => armsOf([r]).length)) : regions)
  }
  // From the search on the home screen, see search/everything.js for what a result holds.
  const openFound = ({ on, ref, section, side: asked }) => {
    const about = { part: partById, injury: injuryById, organ: organById }[on]?.get(ref)
    if (asked && about && armsOf(about.regions).length) setArm(asked)
    const screen = { part: 'explore', region: 'explore', injury: 'injury', case: 'cases', note: 'notes', organ: 'isolate' }[on]
    // Forward in the browser cannot bring back one part, so then it opens the region menu.
    if (!history.state?.away) history.pushState({ away: screen === 'explore' ? 'regions' : screen }, '')
    if (on === 'region') open(screen, ref)
    else if (on === 'organ') {
      openOrgan(ref)
      setFoundAt({ ref: `organ-${ref}`, section })
    }
    else if (on === 'part') {
      const places = regionsFor([ref], [], armNow.current)
      const { layer } = partById.get(ref)
      open(screen, places)
      bringBack(ref)
      if (layers[layer] === 'hidden') setLayers({ ...layers, [layer]: 'shown' })
      if (section) {
        setMode('study')
        setSheet('middle')
        setFoundAt({ ref, section })
      }
      show(ref, { close: true, slow: true }, places)
    } else {
      open(screen)
      if (on === 'injury') openInjury(ref)
      else if (on === 'case') start([caseById.get(ref)], 1, 'case')
      else openNote(store.get().notes.find((n) => n.id === ref))
    }
  }

  const backToOrgan = organId && backTo(organById.get(organId))

  const resetLayers = () => {
    setLayers(START_LAYERS)
    setTwigs(true)
    setHiddenParts(NONE)
  }
  const hidePart = () => {
    setHiddenParts(new Set([...hiddenParts, selectedId]))
    setSelectedId(null)
  }

  const part = partById.get(selectedId)
  const inInjury = mode === 'injury'
  // The patient of a mystery, or a missed one that is shown with the results.
  const inMystery = mode === 'exam' && session.kind === 'mystery'
  const patientId = inMystery ? (session.phase === 'done' ? shownId : session.queue[0]) : inInjury ? injuryId : null
  const unsolved = inMystery && session.phase === 'asking'
  const injury = useMemo(() => {
    if (!patientId) return null
    const data = injuryById.get(patientId)
    const effects = unsolved ? secretOf(patientId) : effectsOf(data)
    // Lymph nodes only show in an injury that is about them.
    return { ...data, ...effects, hidden: new Set([...LYMPH_NODES.filter((id) => !effects.signs.has(id)), ...(data.hide ?? [])]) }
  }, [patientId, unsolved])
  const inExam = mode === 'exam' || mode === 'setup' || mode === 'cases'
  const asking = mode === 'exam' && session.phase !== 'done'
  const inFind = asking && session.kind === 'find'
  const inCase = asking && session.kind === 'case'
  const quizzing = asking && session.kind === 'organ'
  const examining = asking && inMystery
  const partying = asking && session.kind === 'potato'
  const thinking = inCase && session.phase === 'asking'
  const finding = inFind && session.phase === 'asking'
  const askedLayer = inFind ? partById.get(session.queue[0]).layer : null
  const wrongId = inFind && session.phase === 'answered' && !session.correct ? session.picked : null
  const foundWrong = inFind && session.phase === 'answered' && !session.correct
  const organ = mode === 'organ' ? organById.get(organId) : null
  // The organ that is alone in view.
  const alone = useMemo(() => (organ?.bones && withBones ? { ...organ, around: organ.bones } : (organ ?? quizOrgan)), [organ, withBones, quizOrgan])
  const step = organ && tour !== null ? TOURS[organ.id].steps[tour] : null
  const lit = useMemo(() => {
    if (step) return Object.assign(new Set(step.also), { onTop: step.onTop })
    if (injury) return NONE // nothing extra is lit, but nothing fades either
    if (wrongId) return new Set([wrongId])
    return related && selectedId ? relatedIds(selectedId) : null
  }, [step, injury, wrongId, related, selectedId])
  const shownLayers = useMemo(() => {
    if (alone) {
      const own = layersOfOrgan(alone)
      if (lit) return layersForRelated(own, [selectedId, ...lit])
      const layer = partById.get(selectedId)?.layer
      return own[layer] === 'hidden' ? { ...own, [layer]: 'only' } : own
    }
    if (askedLayer && !foundWrong) return layersToSearch(askedLayer)
    if (injury) return layersForInjury(injuryView, injury, selectedId)
    if (thinking || mode === 'setup' || mode === 'cases') return START_LAYERS
    if (mode === 'exam') return layersAround(selectedId)
    if (lit) return layersForRelated(layers, [selectedId, ...lit])
    const layer = partById.get(selectedId)?.layer
    return visiting && layers[layer] === 'hidden' ? { ...layers, [layer]: 'only' } : layers
  }, [mode, selectedId, layers, lit, askedLayer, foundWrong, thinking, injury, injuryView, visiting, alone])
  // On a visit, a part the student has hidden is still shown while its notes are open.
  const shownHidden = useMemo(
    () => (visiting && hiddenParts.has(selectedId) ? new Set([...hiddenParts].filter((p) => p !== selectedId)) : hiddenParts),
    [visiting, hiddenParts, selectedId],
  )
  const besideOrgan = useMemo(
    () => alone && hiddenBeside(alone, Boolean(alone.inside) && (inside || Boolean(step)), new Set([wholeOf(selectedId), ...(lit ?? [])]), step?.hide),
    [alone, inside, step, selectedId, lit],
  )
  const noTwigs = useMemo(() => (alone ? new Set([...besideOrgan, ...(alone.bare ?? []), ...(alone.around ?? [])]) : undefined), [alone, besideOrgan])
  const seeThrough = useMemo(() => {
    const around = new Set(alone?.around)
    const all = [...around, ...((inside && alone?.inside?.through) || [])]
    return all.length ? Object.assign(new Set(all), { around }) : null
  }, [alone, inside])
  // A visit or Show related can need a part of a region that is not open. It is then there for as long as that lasts.
  const inView = regionsFor([selectedId, ...(lit ?? [])], regions, arm).join()
  const oneArm = Boolean(alone) && armsOf(inView.split(',')).length === 1
  const shownRegions = useMemo(() => Object.assign(inView.split(','), { oneArm }), [inView, oneArm])
  const views = areasOf(shownRegions)
  const following = (id) => views[(views.findIndex((a) => a.id === id) + 1) % views.length]
  const area = view.area ?? views[0].id
  const side = view.side ?? 'palm'
  // The views of an injury, in the order of the button. Tendon injuries start with their muscle in view.
  const inHand = injury?.regions.join() === HAND_REGION.join()
  const areas = inHand
    ? [injury.area === 'reach' && 'reach', injury.near && 'close', injury.area !== 'reach' && 'hand', 'forearm'].filter(Boolean)
    : [injury?.near && 'close', ...views.map((a) => a.id.replace('right ', ''))].filter(Boolean)
  // The same injury or topic, on the other arm. The camera looks from the same side.
  const hasArms = Boolean(injury || organ) && armsOf(shownRegions).length === 1
  const switchArm = (next) => {
    if (next === arm) return
    setArm(next)
    setRegions(onArm(regions.map(modelOf), next))
    setView({ ...view, right: next === 'right', keep: false })
  }
  const nextArea = areas.length > 1 ? areas[(areas.indexOf(area) + 1) % areas.length] : null

  const turnInjury = () => setView({ area, near: injury.near, side: OPPOSITE[side], clear: true })
  const seeNextArea = () => setView({ side, area: nextArea, near: injury.near, clear: true })

  const withSheet = mode === 'study' || mode === 'organ' || (inInjury && Boolean(injury))
  const withSearch = !inExam && !inInjury && !alone
  const layerBar = !atFront && !inExam && !inInjury && !lit && !organ
  const classes = [
    'app',
    atFront ? `at-${mode}` : mode !== 'explore' && 'with-panel',
    injury && 'with-key',
    withSheet && `with-sheet sheet-${sheet}`,
    !layerBar && 'no-layers',
    !withSearch && 'no-search',
  ]

  return (
    <main className={classes.filter(Boolean).join(' ')}>
      <div className="stage">
        <ViewerError onFail={handleFailed}>
          <Viewer
            home={atFront}
            still={reducedMotion() || !turning || !quality.turning}
            onStage={setStage}
            regions={shownRegions}
            view={view}
            layerStates={shownLayers}
            hiddenParts={besideOrgan ?? (finding ? peeled : injury ? injury.hidden : inExam ? NONE : shownHidden)}
            bare={noTwigs}
            glassy={seeThrough}
            selectedId={selectedId}
            onSelect={select}
            onArm={tapArm}
            onLayer={handleLayer}
            onReady={handleReady}
            onFocus={setLoadedId}
            sideShown={sideShown}
            locked={atFront || (inExam && !finding && !examining) || (inInjury && !injury) || Boolean(step)}
            tapLayer={finding ? askedLayer : null}
            lit={lit}
            injury={injury}
            injuryView={injuryView}
            twigs={alone ? (!inside || startsInside(alone)) && !step && hasTwigs(alone) : layerBar && twigs}
            solo={Boolean(alone)}
            prepareFor={mode === 'isolate' ? 'organ' : mode === 'isolate-list' ? topicKind : null}
            moving={moving}
            onTouch={handleTouch}
            through={mode === 'study' || Boolean(alone) || inInjury || examining || foundWrong || (mode === 'explore' && selectedId === foundId)}
          />
          {injury && <SignKey injury={injury} view={injuryView} />}
          {!failed && (mode === 'explore' || withSheet || asking) && (
            <ViewTools moving={moving} onMoving={setMoving} changed={changed} onCentre={() => setView({ ...view, keep: false })} />
          )}
        </ViewerError>
      </div>

      {!failed && <div className="veil" />}
      <Home
        open={mode === 'home' && !loading && !failed}
        stage={stage}
        onOpen={leaveHome}
        onFind={openFound}
      />
      <Regions open={mode === 'regions'} onPick={(ids) => open('explore', ids)} onHome={goHome} />
      <IsolateKinds open={mode === 'isolate'} onPick={openTopics} onHome={goHome} />
      <IsolateList open={mode === 'isolate-list'} kind={topicKind} lastId={lastTopic} onPick={(id) => openOrgan(id)} onKinds={() => open('isolate')} onHome={goHome} />
      <ExamKinds
        open={mode === 'exam-kinds'}
        onPick={(kind) => {
          setExamKind(kind)
          open('setup')
        }}
        onHome={goHome}
      />
      {mode === 'settings' && <Settings onHome={goHome} />}
      {mode === 'notes' && <MyNotes onHome={goHome} onOpenNote={openNote} onTest={testMe} />}

      <Intro open={Boolean(loading)} loaded={loaded} waiting={waiting} />

      {!atFront && (
        <header className="top">
          <h1>{APP_NAME}</h1>
          <div className="top-actions">
            {withSearch && <Search onPick={pick} />}
            <button type="button" className="button" onClick={goHome}>
              Home
            </button>
          </div>
        </header>
      )}
      {layerBar && !alone && (
        <LayerBar
          regions={shownRegions}
          states={layers}
          onChange={(id, state) => setLayers({ ...layers, [id]: state })}
          twigs={twigs}
          onTwigs={setTwigs}
        />
      )}

      {mode === 'study' && (
        <Study
          part={part}
          among={quizOrgan?.parts.map((id) => partById.get(id))}
          regions={shownRegions}
          sheet={sheet}
          onSheet={setSheet}
          section={fromNotes?.on === 'part' && fromNotes.ref === selectedId ? fromNotes.section : foundAt?.ref === selectedId ? foundAt.section : null}
          related={related}
          backId={trail.at(-1)}
          onStep={study}
          onLink={followLink}
          onBack={goBack}
          onRelated={(on) => goToPart(selectedId, on)}
          onClose={closeNotes}
          closeText={casePart ? 'Back to the case' : quizPart ? 'Back to the quiz' : injuryId ? 'Back to the injury' : fromNotes ? 'Back to My notes' : 'Close notes'}
        />
      )}
      {organ && step && (
        <OrganTour organ={organ} at={tour} sheet={sheet} onSheet={setSheet} onStep={(at) => showStep(organ, at)} onClose={closeTour} />
      )}
      {organ && !step && !part && (
        <OrganPanel
          organ={organ}
          sheet={sheet}
          onSheet={setSheet}
          section={fromNotes?.section ?? (foundAt?.ref === `organ-${organ.id}` ? foundAt.section : undefined)}
          inside={inside}
          onInside={setInside}
          withBones={withBones}
          onBones={setWithBones}
          onTurn={() => setView({ ...viewOf(organ), side: OPPOSITE[view.side ?? sideShown.current] })}
          onTour={() => showStep(organ, 0)}
          onPart={(id) => {
            setTrail([])
            organPart(id)
          }}
          onLink={(id) => {
            setTrail([])
            organPart(id)
          }}
          onInjury={(id) => {
            setMode('injury')
            openInjury(id)
          }}
          onCase={(id) => start([caseById.get(id)], 1, 'case')}
          arm={hasArms && arm}
          onArm={switchArm}
          onQuiz={(questions) => start(questions, 10, 'organ')}
          onClose={() => (fromNotes ? open('notes') : openTopics(organ.kind))}
          closeText={fromNotes ? 'Back to My notes' : `All ${kindById.get(organ.kind).name.toLowerCase()}`}
        />
      )}
      {organ && !step && part && (
        <Study
          part={part}
          regions={shownRegions}
          among={organ.parts.map((id) => partById.get(id))}
          sheet={sheet}
          onSheet={setSheet}
          backId={trail.at(-1)}
          onStep={(id) => {
            setTrail([])
            organPart(id)
          }}
          onLink={(id) => {
            setTrail([...trail, selectedId])
            organPart(id)
          }}
          onBack={() => {
            setTrail(trail.slice(0, -1))
            organPart(trail.at(-1))
          }}
          onClose={() => {
            setTrail([])
            setSelectedId(null)
            setView(viewOf(organ))
          }}
          closeText={backTo(organ)}
        />
      )}
      {inInjury && !injury && (
        <InjuryList lastId={lastInjury} onPick={openInjury} />
      )}
      {inInjury && injury && (
        <InjuryPanel
          key={injury.id}
          id={injury.id}
          sheet={sheet}
          onSheet={setSheet}
          section={fromNotes?.section}
          effects={injury}
          view={injuryView}
          onView={setInjuryView}
          nextArea={nextArea}
          arm={hasArms && arm}
          onArm={switchArm}
          onTurn={turnInjury}
          onArea={seeNextArea}
          partId={selectedId}
          onPart={showInInjury}
          onStudy={study}
          onList={() => (session?.kind === 'mystery' ? backToMystery() : organId ? openOrgan(organId) : open(fromNotes ? 'notes' : 'injury'))}
          listText={session?.kind === 'mystery' ? (session.phase === 'done' ? 'Back to results' : 'Back to mystery') : organId ? backToOrgan : fromNotes ? 'Back to My notes' : 'All injuries'}
        />
      )}
      {mode === 'setup' && (
        <ExamSetup
          kind={examKind}
          chosen={examChosen}
          onChosen={setExamChosen}
          places={places}
          onPlaces={choosePlaces}
          onStart={(...exam) => {
            setRated(examKind)
            start(...exam, covered(places))
          }}
          party={party}
          onParty={setParty}
          onPlay={startPotato}
          onOther={() => open('exam-kinds')}
        />
      )}
      {mode === 'cases' && <CasesSetup places={places} onPlaces={choosePlaces} onStart={start} />}
      {inCase && (
        <ExamCase
          session={session}
          onAnswer={handleCase}
          onNext={() => goTo(next(session))}
          onStudy={study}
          onEnd={() => goTo(finish(session))}
        />
      )}
      {quizzing && (
        <ExamOrgan
          session={session}
          onAnswer={handleQuiz}
          onNext={() => goTo(next(session))}
          onStudy={study}
          onEnd={() => goTo(finish(session))}
        />
      )}
      {examining && (
        <ExamMystery
          session={session}
          injury={injury}
          view={injuryView}
          onView={setInjuryView}
          partId={selectedId}
          nextArea={nextArea}
          onTurn={turnInjury}
          onArea={seeNextArea}
          onClue={() => setSession(openClue(session))}
          onAnswer={handleAnswer}
          onNext={() => goTo(next(session))}
          onOpen={openSolved}
          onEnd={() => goTo(finish(session))}
        />
      )}
      {partying && (
        <PotatoGame
          game={session}
          loaded={loadedId === selectedId}
          onBegin={() => play(begin(session))}
          onAnswer={(choice) => play(answerPotato(session, choice))}
          onPassed={() => play(passOn(session))}
          onBoom={() => play(boom(session))}
          onNextRound={() => play(nextRound(session))}
          onEnd={() => play(endGame(session))}
        />
      )}
      {asking && !inFind && !inCase && !quizzing && !examining && !partying && (
        <ExamQuestion
          session={session}
          loaded={loadedId === selectedId}
          onAnswer={handleAnswer}
          onNext={() => goTo(next(session))}
          onEnd={() => goTo(finish(session))}
        />
      )}
      {inFind && (
        <ExamFind
          session={session}
          loaded={loadedId === askedLayer}
          guessId={selectedId}
          peeled={peeled.size}
          nextArea={views.length > 1 && following(stand.area).name}
          onAnswer={handleFound}
          onHide={() => {
            setPeeled(new Set([...peeled, selectedId]))
            setSelectedId(null)
          }}
          onUnhide={() => setPeeled(NONE)}
          onTurn={() => lookFrom({ side: stand.side === 'palm' ? 'back' : 'palm' })}
          onArea={() => lookFrom({ area: toArea(following(stand.area).id) })}
          onNext={() => goTo(next(session))}
          onEnd={() => goTo(finish(session))}
        />
      )}
      {mode === 'exam' && !asking && (
        <ExamResults
          session={session}
          newBest={newBest}
          shownId={shownId}
          onShow={(id) => showMissed(id)}
          onOpen={openSolved}
          onStudy={study}
          onAgain={() => (session.kind === 'potato' ? startPotato(session.parts, session.pool) : organId ? openOrgan(organId) : open(fromNotes ? 'notes' : session.kind === 'case' ? 'cases' : 'setup'))}
          againText={session.kind === 'potato' ? 'Play again' : organId ? backToOrgan : fromNotes ? 'Back to My notes' : session.kind === 'case' ? 'More cases' : 'New exam'}
          onOther={organId || fromNotes || session.kind === 'case' ? undefined : () => open('exam-kinds')}
        />
      )}

      {mode === 'explore' && (
        <footer className="bottom">
          <div className="label" aria-live="polite">
            {part ? (
              <>
                <h2>{part.name}</h2>
                <p>
                  {sideIn(part, shownRegions) && `${sideIn(part, shownRegions)} side. `}
                  {part.group}
                </p>
                {headsOf(part.id).length > 0 && (
                  <p className="hint">
                    {part.whole ? `Tap it again for the whole ${kindOf(part)}.` : `Has ${headsOf(part.id).length} parts. Tap it again to pick one.`}
                  </p>
                )}
              </>
            ) : (
              <p>Tap any part to see its name and study it.</p>
            )}
          </div>
          <div className="actions">
            {part && (
              <>
                <button type="button" className="button button-main" onClick={() => study(part.id)}>
                  Study this part
                </button>
                <button type="button" className="button" onClick={hidePart}>
                  Hide it
                </button>
              </>
            )}
            {(hiddenParts.size > 0 || LAYERS.some((l) => layers[l.id] !== l.start)) && (
              <button type="button" className="button" onClick={resetLayers}>
                Reset layers
              </button>
            )}
            <button
              type="button"
              className="button"
              onClick={() => setView({ area, side: (view.side ?? sideShown.current) === 'palm' ? 'back' : 'palm' })}
            >
              Turn over
            </button>
            {views.length > 1 && (
              <button type="button" className="button" onClick={() => setView({ side: view.side ?? sideShown.current, area: toArea(following(area).id) })}>
                See {following(area).name}
              </button>
            )}
          </div>
        </footer>
      )}
      <NoteLayer />
    </main>
  )
}
