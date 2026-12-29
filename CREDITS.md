# Credits and licenses

These credits must also be shown inside the app.

## 3D models

### BodyParts3D (bones, skin and a few soft parts)
- Credit: **BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International**
- Official source and license: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html
- Version 4.0: official site, downloaded 25 December 2026. Used for the inferior phrenic arteries in `public/models/chest/arteries.glb` (moved up 2 to 20 mm, to just under our diaphragm), and in `public/models/abdomen/` for the vessels inside the liver, fitted into the liver of 3.0 (`scripts/fit_liver_vessels.mjs`).
- Version 3.0: copy at https://github.com/Kevin-Mattheus-Moerman/BodyParts3D, downloaded 25 December 2026. Files: `bones.glb` and `skin.glb` in `public/models/left-hand/`, and the same two files in `public/models/left-upper-arm/`, and `bones.glb` in `public/models/chest/`, and the discs in `ligaments.glb` and the posterior interventricular artery in `arteries.glb` there. In `public/models/abdomen/`: the bones, the skin, the discs, all organs but the bile ducts, the omenta and the lymph nodes, and the largest arteries and veins. In `public/models/back/`: the bones (occipital bone, C1 to C7, coccyx), the discs of the neck, the skin, and the deep muscles of the back
  - The palmar interossei in `muscles.glb` in `public/models/left-hand/` are from this version too (`FMA42403`), because Z-Anatomy has only one of the three. They have 2,400 of their 5,364 triangles: the surface moved by 0.01 mm on average and 0.3 mm at most.
  - The flexor retinaculum in `ligaments.glb` there is from this version too (`FMA40121`), because the one of Z-Anatomy lies above the wrist and not between the four bones it is attached to. It has 3,000 of its 10,634 triangles.
  - The scapula has 16,000 of its 121,816 triangles, so phones can draw it. Its surface moved by 0.01 mm on average and 0.07 mm at most.
  - The bones of the chest have fewer triangles too. No surface moved by more than 0.02 mm on average.
  - That copy states an older license, so we also show its credit: **BodyParts3D, © The Database Center for Life Science licensed under CC Attribution-Share Alike 2.1 Japan**
- Paper: Mitsuhashi et al., Nucleic Acids Research, 2009, doi:10.1093/nar/gkn613

### Z-Anatomy (muscles, ligaments, arteries, veins, nerves, organs)
- Credit: **Z-Anatomy, the libre 3D atlas of anatomy, CC BY-SA 4.0** (https://www.z-anatomy.com). Based on BodyParts3D.
- Human model authors: Kousaku Okubo, Gauthier Kervyn
- Source: https://github.com/Z-Anatomy/Models-of-human-anatomy, downloaded 25 December 2026. Files: `muscles.glb`, `ligaments.glb`, `arteries.glb`, `veins.glb` and `nerves.glb` in `public/models/left-hand/`, and the same five files in `public/models/left-upper-arm/` and `public/models/chest/` (without the discs and the two arteries named above). In `public/models/abdomen/`: the muscles, the ligaments without the discs, and the superficial epigastric arteries and veins. In `public/models/back/`: the nuchal and the pelvic ligaments, the thoracolumbar fascia, the vertebral, deep cervical and occipital arteries, the vertebral veins, and the tendon color of the deep muscles
- License: https://creativecommons.org/licenses/by-sa/4.0/. Our changed files above are shared under the same license.
- Its license document, read on 25 December 2026, says material shared before 2027 is CC BY-SA 4.0, and material shared from 2027 is CC BY-NC-SA 4.0 (non-commercial). Check the license again before downloading a newer version.
- It also says that an app made to read the model must share its changed models **and its code** under the same license. **Do this before the app goes online.**
- Not used: its kidney (CC BY-NC 4.0) and inner ear (CC BY-NC-SA 4.0).

### Small branches
The small branches of the arteries, veins and nerves (`twigs-*.bin`) are not from a model. A program draws them (`scripts/grow_twigs.py`), to show the general pattern: they start on the vessels and nerves of the models below, and end on what these supply. They differ in every person. They are shared under CC BY-SA 4.0, like the models they start from.

### Open3DModel (extensor hoods and lateral bands of the fingers, eight arteries and four groups of veins of the forearm and hand, and pieces of the armpit and upper arm)
- Credit: **Open3DModel - Upper limb - English labels at AnatomyTOOL.org by Open3D project, Jan Kooloos, RadboudUMC, Eungyeol Lee, LUMC et al, license: CC BY-SA 4.0** (https://anatomytool.org/open3dmodel). Based on Z-Anatomy and BodyParts3D.
- Source: https://caskanatomy.info/open3dmodelfiles/upper-limb/upper-limb-obj.zip, downloaded 26 December 2026. In `ligaments.glb`: the parts `extensor-hoods` and `lateral-bands`. In `arteries.glb`: the common, anterior, posterior and recurrent interosseous arteries, the radial and ulnar recurrent arteries, the palmar carpal arch and the perforating arteries of the hand. In `veins.glb`: the anterior and posterior interosseous veins, the palmar venous network and the intercapitular veins
- License: https://creativecommons.org/licenses/by-sa/4.0/. Our changed file is shared under the same license.
- Only the plain shapes were used. The textures in its Blender and GLB files are non-commercial (CC BY-NC-SA 4.0) and are not used.

## What we changed
- Bones: picked out the left hand and forearm bones, converted units to metres, joined duplicate points, and smoothed the shading
- Skin: cut out the left forearm and hand, kept the outer surface, and divided it into nine areas using the nearest bones. Each spot is also marked with the nerve that usually feels it, for Injury mode. All borders are approximate. The skin of the shoulder, upper arm, armpit, upper chest and shoulder blade is in six more areas, by the muscle or bone under each spot. It ends at the collarbone and neck, the midline, and below the shoulder blade. The color and pores are our own surface effect. The shape was not changed.
- Skin of the chest (`public/models/chest/skin.glb`): cut from the same model by `scripts/export_chest_skin.py`, outer surface only, divided into areas. The right half has the same areas as the left. The surface is not reshaped.
- Z-Anatomy parts: resized all of them together to 96.8% and moved them to fit the bones, joined the heads of the same muscle, cut long vessels and nerves above the elbow (the piece above the cut is in the files of the upper arm, and the two meet exactly), and added colors for muscle and tendon
- Armpit and upper arm, from Open3DModel: the superior thoracic and thoraco-acromial artery, the lateral cord, the lateral and medial pectoral nerve, the posterior cutaneous nerve of the arm, the two roots and the upper part of the median nerve, and the upper part of the musculocutaneous nerve. Our main model lacks them, or starts the median and axillary nerve from the wrong cord, or has the lateral pectoral nerve in front of its muscle and the medial one away from its cord. The first 3 mm of the medial pectoral nerve are drawn.
- Vessels and nerves of the arm that ran through a bone or a muscle in Z-Anatomy, or on the wrong side of one, also come from Open3DModel, mirrored (28 December 2026). Hand and forearm: the ulnar artery and veins, the superficial palmar arch, the common and proper palmar digital arteries, the superficial branch of the radial nerve, and the medial and posterior cutaneous nerves of the forearm. Shoulder and upper arm: the anterior and posterior circumflex humeral and the thoracodorsal artery, the brachial veins, the upper subscapular nerve, the profunda brachii artery with its two end branches, the superior ulnar collateral artery, and the ulnar nerve from the armpit to just above the wrist. Of the palmar digital arteries, those of the thumb and of the lateral side of the index finger are still from Z-Anatomy, and so are the ends of the two nerves of the forearm that reach the wrist and hand.
- Three veins are **drawn** beside their arteries, because no model has them in the right place: the superficial venous palmar arch (Moore page 475), and the anterior and posterior circumflex humeral vein (`scripts/draw_arm_lines.mjs`).
- Short joints are **drawn**, 2 to 22 mm long: they connect pieces of the two models (`"drawn"` in the two parts lists of the arm, and `scripts/draw_arm_lines.mjs`). The medial cord is the first piece of the ulnar nerve in Z-Anatomy, under its right name.
- Two skin nerves of the chest are **drawn** as simple lines, because no model has them: the supraclavicular and the intercostobrachial nerves of both sides (`scripts/draw_skin_nerves.py`). The courses follow Moore's and Gray's descriptions.
- Organs of the chest (`organs.glb`): fewer triangles. No surface moved by more than 0.03 mm on average, the pleura 0.15 mm. The windpipe and food pipe are cut at the neck. The colors are our own.
- Chest: the vessels and nerves have fewer triangles than in the sources. No surface moved by more than 0.04 mm on average and 0.6 mm at most.
- Some parts of the chest are **drawn**, because no free model has them. Each follows a source:
  - The front flap of the mitral and of the tricuspid valve, with their cords (`scripts/draw_valve_flaps.py`): between the other flaps of the same valve, with the length measured in healthy adults (PMC10257802).
  - The heart sac (`scripts/draw_sac_and_nerves.py`): a thin bag just outside our own heart, up to where Moore and Gray's say it ends.
  - The phrenic nerves, the recurrent laryngeal nerves, the lower part of both vagus nerves and the thoracic duct (the same script): lines along the course that Moore and Gray's describe. The top of the vagus nerves is Z-Anatomy's.
  - The lymph nodes of the chest and armpit (`scripts/place_lymph_nodes.mjs` and `scripts/draw_lymph_nodes.py`). Their shape is the capsule of a real, scanned lymph node from the Human Reference Atlas (`Yao_capsule_of_lymph_node`, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [humanatlas.io](https://humanatlas.io/)), with fewer triangles and made smaller, to 8 mm long (5.5 mm inside the lungs). Their places follow Z-Anatomy where these agree with Moore, Gray's and Bailey & Love, and otherwise the vessels that these books name. Number, size and place differ in every person.
- Abdomen (28 December 2026): the organs and muscles have fewer triangles. The skin (`scripts/export_abdomen_skin.py`) is cut from the same model as that of the chest and ends at the groin and the iliac crests. The borders between the parts of an organ, such as the fundus and body of the stomach, are approximate.
- Most of the smaller parts of the abdomen are **drawn**, because no free model has them in a shape that fits these organs. Each follows the course that Moore and Gray's describe, along our own organs:
  - The greater omentum (`scripts/draw_omentum.py`), laid over our own intestines, and the lesser omentum (`scripts/draw_lesser_omentum.mjs`), between our own liver and stomach.
  - The bile ducts, from our own liver and gallbladder to our own duodenum.
  - The branches of the celiac trunk and of both mesenteric arteries with the veins beside them, the suprarenal, lumbar, median sacral, iliolumbar, inferior epigastric and deep circumflex iliac vessels, and the para-umbilical veins (`scripts/draw_abdomen_vessels.mjs` and `scripts/abdomen/`).
  - The nerves: subcostal, iliohypogastric, ilio-inguinal, genitofemoral, lateral cutaneous of the thigh, femoral, obturator, lumbosacral trunk, splanchnic, the celiac ganglia, and the abdominal part of the sympathetic trunks and vagus nerves.
  - The lymph nodes, made as those of the chest.
  - The intercostal nerves of the chest are drawn too, so that they lie below their arteries.
- Back (28 December 2026): the bones and muscles have fewer triangles. The sacrum and the coccyx are one bone in the source, divided here at the joint between them. The skin (`scripts/export_back_skin.py`) is cut from the same model as that of the chest. The borders between the parts of a vertebra are approximate.
- Some parts of the back are **drawn**, because no free model has them, or only under a license that we cannot use:
  - The ligaments of the atlas and axis and the capsules of the zygapophysial joints (`scripts/draw_back_ligaments.mjs`), between our own bones, after Moore.
  - The spinal cord with its coverings, the roots, cauda equina, ganglia, spinal nerves and posterior rami with their skin branches, the arteries and veins of the cord, the veins of the vertebrae, and the dorsal branches of the segmental arteries (`scripts/draw_back.mjs` and `scripts/back/`), inside and around our own vertebrae, after Moore and Gray's. The size and height of the segments of the cord follow measurements in healthy people: Frostell and others 2016, Frontiers in Neurology 7:238 ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5179522/).
- The front papillary muscle of the left ventricle is from BodyParts3D 3.0 (`FMA9352nsn`).
- Open3DModel parts: **mirrored from the right arm to the left**, then resized to 96.7% and moved to fit the finger bones, all together. The pieces of the four fingers were joined into one part
- All files were converted to GLB, a web 3D format. The app uses packed copies of them (`scripts/small_models.mjs`): points rounded by at most 0.002 mm in each direction, all shapes the same
- The left hand is probably a mirrored right hand in the source files. We did not mirror it ourselves, except for the Open3DModel parts.
- **The right arm is our left arm, mirrored** (29 December 2026). The app does it (`src/viewer/mirror.js`), so it has no files of its own. Beside the chest or back the right shoulder of those regions is used, which is the real right side of the source where that has one. The edge of the mirrored skin is laid against the skin of the trunk: less than a millimetre almost everywhere, and up to 1 cm along the skin at one corner of the armpit. That fades out within 25 mm (`src/viewer/seam.js`). The light model of the home screen holds the mirrored arm too (`scripts/make_home_model.py`).
- No part was reshaped by hand

- Pelvis (28 December 2026). BodyParts3D 3.0: the upper parts of the femurs (cut at 66 cm height), the buttock muscles and those of the pelvic floor, the tendinous arches, urinary bladder, rectum and anal canal. Z-Anatomy: the pubic and hip ligaments, obturator membranes and iliotibial tracts. The surfaces are not reshaped.
- Open3DModel lower limb, **mirrored to make the left side** (the source has only a right side): the gluteal, obturator internus and iliopectineal bursae, the sacral plexus and the sciatic nerves (`"mirrored": true` in `pelvisParts.json`). The other nerves of the buttock and pelvic floor are drawn along its courses, on our own bones and muscles.
  - Credit: **Open3DModel - Lower limb at AnatomyTOOL.org by Open3D project, license: CC BY-SA 4.0** (https://anatomytool.org/open3dmodel). Source: https://caskanatomy.info/open3dmodelfiles/lower-limb/lower-limb-obj.zip
- **Drawn** in the pelvis, after Moore and Gray's, on our own bones and organs: the external anal sphincter, perineal body and anococcygeal ligament (`scripts/draw_pelvis_parts.mjs`); the branches of the internal iliac arteries and veins, the rectal venous plexus, the hypogastric plexuses, pelvic splanchnic nerves and nerve to the piriformis (`scripts/draw_pelvis.mjs`, `scripts/pelvis/`); the lymph nodes, placed as those of the chest.
- Pelvis, skin (29 December 2026): BodyParts3D 3.0 (`FMA7163`), cut at 66 cm height. The model is genderless for now, so a spot between the thighs is taken out and closed with a smooth plain piece, which is **drawn** (`scripts/export_pelvis_skin.py`). It is not anatomy. The scan within 14 mm of that piece is smoothed, by 1.5 mm at most.
- The model is genderless for now: no reproductive organs and nothing that belongs only to them.

## Software
React, Vite, three.js, React Three Fiber, Drei and three-mesh-bvh (all MIT licensed). Font: Atkinson Hyperlegible Next (SIL Open Font License 1.1). Models prepared with Blender.
