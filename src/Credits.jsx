import { useRef } from 'react'
import { APP_NAME, CODE_URL, FULL_APP } from './config.js'
import { PHOTOS } from './data/photos.js'

function Link({ to, children }) {
  return (
    <a href={to} target="_blank" rel="noreferrer">
      {children}
    </a>
  )
}

// What only the full app has.
function FullAppCredits() {
  return (
    <>
      <p>
        Study notes, cases and injuries: in our own words. Every fact was looked up in the textbooks and medical
        websites named under each text. Their publishers and authors have no part in this app.
      </p>
      <p>
        Photos and X-rays in Injury mode, resized, cropped or unchanged:{' '}
        {Object.values(PHOTOS).map(({ by, license, licenseUrl, page }, i) => (
          <span key={page}>
            {i > 0 && '; '}
            <Link to={page}>{by}</Link>, {licenseUrl ? <Link to={licenseUrl}>{license}</Link> : license}
          </span>
        ))}
        .
      </p>
      <p>
        Spoken welcome: an AI voice, made with <Link to="https://fish.audio">Fish Audio</Link>.
      </p>
      <p>
        Study notes, cases, injury texts, the name {APP_NAME} and the spoken welcome: © 2026 Husnain, all rights
        reserved. Please do not copy them.
      </p>
    </>
  )
}

export default function Credits() {
  const dialog = useRef(null)
  return (
    <>
      <button type="button" className="button" onClick={() => dialog.current.showModal()}>
        Credits
      </button>
      <dialog
        ref={dialog}
        className="credits"
        aria-labelledby="credits-title"
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
      >
        <div className="credits-body">
          <h2 id="credits-title">Credits</h2>
          <p>
            Muscles, ligaments, vessels, nerves and organs: <Link to="https://www.z-anatomy.com">Z-Anatomy</Link>, the
            libre 3D atlas of anatomy, by Kousaku Okubo and Gauthier Kervyn,{' '}
            <Link to="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</Link>. We resized them to
            fit the bones, joined parts of the same muscle, cut long vessels and nerves above the elbow, and
            colored them. The changed models are under the same license.
          </p>
          <p>
            Extensor hoods and lateral bands of the fingers, twelve arteries and five groups of veins of the forearm
            and hand, nine arteries of the shoulder and arm, the brachial veins, the lateral cord,
            the upper subscapular and the two pectoral nerves, the posterior cutaneous nerve of the arm, the medial and
            posterior cutaneous nerves of the forearm, the superficial branch of the radial nerve, the ulnar nerve down
            to the wrist, and the upper part of the median and musculocutaneous nerves:{' '}
            <Link to="https://anatomytool.org/open3dmodel">Open3DModel - Upper limb - English labels</Link> at
            AnatomyTOOL.org by Open3D project, Jan Kooloos, RadboudUMC, Eungyeol Lee, LUMC et al,{' '}
            <Link to="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</Link>. The source has only a
            right arm, so we mirrored these parts, and resized and moved them to fit the bones. The changed models
            are under the same license.
          </p>
          <p>
            Bones and skin, most organs and large vessels of the abdomen, and the deep muscles of the back: BodyParts3D, © The Database Center for Life Science licensed under{' '}
            <Link to="https://creativecommons.org/licenses/by/4.0/">CC Attribution 4.0 International</Link>. We
            used version 3.0 from the{' '}
            <Link to="https://github.com/Kevin-Mattheus-Moerman/BodyParts3D">
              copy kept by Kevin Mattheus Moerman
            </Link>
            , which states{' '}
            <Link to="https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en">
              CC Attribution-Share Alike 2.1 Japan
            </Link>
            . We smoothed the shading, gave the shoulder blades and the bones and organs of the trunk fewer triangles, cut out the skin of the left arm,
            shoulder and trunk, and divided that into areas. Its color and pores are our own surface effect.
          </p>
          {FULL_APP && <FullAppCredits />}
          <p>
            The changed 3D models and the code of this app are shared under{' '}
            <Link to="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</Link>
            {CODE_URL && (
              <>
                : <Link to={CODE_URL}>get the models and the code</Link>
              </>
            )}
            .
          </p>
          <p>
            The small branches of the arteries, veins and nerves are drawn by a program, to show the general pattern.
            They are not from a real arm, and differ in every person. The larger ones they start from are from the
            models above. Short joints between the two models, in the arm and hand, are drawn too. So are the superficial venous arch of
            the palm and the two circumflex humeral veins, and in the chest: the supraclavicular, intercostobrachial, intercostal, phrenic and recurrent laryngeal nerves, the lower part of the
            vagus nerves, the thoracic duct, the heart sac, and the front flap of the mitral and tricuspid valve. In the abdomen these are
            drawn along our own organs, after Moore and Gray's: the greater and lesser omentum, the bile ducts, the nerves, and all
            arteries and veins but the largest. In the back, on our own bones, after Moore and Gray's: the ligaments of the atlas
            and axis, the capsules of the small joints, the spinal cord with its coverings, roots, nerves and vessels, and the
            veins of the vertebrae. The cord has the size measured by{' '}
            <Link to="https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5179522/">Frostell and others</Link>.
          </p>
          <p>
            Pelvis: the femurs, buttock and pelvic floor muscles, urinary bladder, rectum and anal canal are from
            BodyParts3D, and the ligaments of the hip from Z-Anatomy. The bursae, the sacral plexus and the sciatic
            nerves are from{' '}
            <Link to="https://anatomytool.org/open3dmodel">Open3DModel - Lower limb</Link> at AnatomyTOOL.org by Open3D
            project, <Link to="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</Link>, and the smaller
            nerves of the buttock and pelvic floor follow its courses. It has only a right side, so the left side is
            mirrored. Drawn after Moore and Gray’s: the external anal sphincter, perineal body, anococcygeal ligament,
            the branches of the internal iliac arteries and veins, the rectal venous plexus, the hypogastric plexuses,
            the pelvic splanchnic nerves and the nerve to the piriformis. The skin is from BodyParts3D, and a smooth
            plain piece between the thighs is drawn.
          </p>
          <p>
            The model is genderless for now: it has no reproductive organs.
          </p>
          <p>
            Lymph nodes: placed by us after the books and Z-Anatomy. Their shape is a scanned lymph node from the{' '}
            <Link to="https://humanatlas.io/">Human Reference Atlas</Link>,{' '}
            <Link to="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Link>, which we made smaller.
          </p>
          <p>
            The left arm is probably a mirrored right arm, and so may be the left side of the trunk. The right arm is our left
            arm, mirrored, and its skin is moved a little at the shoulder to meet that of the trunk. The models and notes are not yet checked by an anatomy expert.
          </p>
          <form method="dialog">
            <button className="button">Close</button>
          </form>
        </div>
      </dialog>
    </>
  )
}
