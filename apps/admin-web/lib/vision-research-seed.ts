import type { ArticleCitation, VisionArticle } from './database.types';

function pubmedUrl(query: string): string {
  return `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(query)}`;
}

function cite(
  title: string,
  authors: string,
  journal: string,
  year: number
): ArticleCitation {
  return {
    title,
    authors,
    journal,
    year,
    url: pubmedUrl(`${title} ${authors.split(',')[0]}`),
  };
}

export function buildStarterVisionArticles(
  adminId: string,
  daysAgoIso: (days: number) => string
): VisionArticle[] {
  return [
    {
      id: '40000000-0000-4000-8000-000000000001',
      slug: 'how-20-20-20-relaxes-focus',
      title: 'How the 20-20-20 Rule Relaxes Your Focusing Muscle',
      category: 'ergonomics',
      summary:
        'Why shifting gaze 20 feet away for 20 seconds resets ciliary muscle lock and reduces digital eye fatigue during heavy screen days.',
      body_markdown:
        'Holding near focus for hours keeps the internal ciliary muscle continuously contracted to steepen the crystalline lens. Looking at an object at least 20 feet (6 meters) away for 20 seconds allows the ciliary muscle to fully relax before visual fatigue builds up.\n\nClinical testing of structured 20-20-20 break reminders demonstrates measurable reductions in end-of-day eye strain, dryness scores, and subjective visual discomfort compared with uninterrupted screen sessions.\n\nPractical Routine: Pair every 20-20-20 far-gaze break with three slow, complete blinks to refresh your tear film and keep your eyes comfortable through long workdays.',
      citations: [
        cite(
          'The effects of breaks on digital eye strain, dry eye and binocular vision: Testing the 20-20-20 rule',
          'Talens-Estarelles C, Cerviño A, García-Lázaro S, Fogelton A, Sheppard A, Wolffsohn JS',
          'Contact Lens and Anterior Eye',
          2023
        ),
        cite(
          'Digital eye strain: prevalence, measurement and amelioration',
          'Sheppard AL, Wolffsohn JS',
          'BMJ Open Ophthalmology',
          2018
        ),
        cite(
          'Computer vision syndrome: a review of ocular causes and potential treatments',
          'Rosenfield M',
          'Ophthalmic and Physiological Optics',
          2011
        ),
      ],
      is_pro_only: false,
      is_published: true,
      sort_order: 1,
      author_id: adminId,
      created_at: daysAgoIso(25),
      updated_at: daysAgoIso(25),
    },
    {
      id: '40000000-0000-4000-8000-000000000002',
      slug: 'complete-vs-partial-blinking',
      title: 'Complete vs. Partial Blinking: Protecting Your Tear Film',
      category: 'blink_science',
      summary:
        'Concentrated screen viewing cuts spontaneous blink rates nearly in half and increases incomplete blinks that accelerate tear evaporation.',
      body_markdown:
        'During intense reading or monitor work, spontaneous blink rate can drop from roughly 15–20 blinks per minute down to 5–7 blinks per minute. Even more importantly, a high percentage of blinks during screen tasks are incomplete—the upper eyelid stops short of touching the lower lid.\n\nWithout full lid contact, the meibomian glands along the lid margins release less protective lipid oil, leaving the aqueous tear film vulnerable to rapid evaporation and gritty end-of-day discomfort.\n\nPractical Routine: Use the Squeeze-Blink Coach drill for 60 seconds after long video calls or reading sprints to retrain relaxed, complete blink closure.',
      citations: [
        cite(
          'Blink Rate, Incomplete Blinks and Computer Vision Syndrome',
          'Portello JK, Rosenfield M, Chu CA',
          'Optometry and Vision Science',
          2013
        ),
        cite(
          'Effect of visual display unit use on blink rate and tear stability',
          'Patel S, Henderson R, Bradley L, Galloway B, Hunter L',
          'Optometry and Vision Science',
          1991
        ),
        cite(
          'TFOS DEWS II Definition and Classification Report',
          'Craig JP, Nichols KK, Akpek EK, et al.',
          'The Ocular Surface',
          2017
        ),
      ],
      is_pro_only: false,
      is_published: true,
      sort_order: 2,
      author_id: adminId,
      created_at: daysAgoIso(24),
      updated_at: daysAgoIso(24),
    },
    {
      id: '40000000-0000-4000-8000-000000000003',
      slug: 'understanding-binocular-eye-teaming',
      title: 'Binocular Eye Teaming & Dynamic Visual Tracking',
      category: 'research',
      summary:
        'How smooth pursuit, saccades, and binocular convergence work together to maintain comfortable single vision during reading and motion.',
      body_markdown:
        'Clear, effortless vision depends on precise coordination between both eyes aiming at the exact same point in space while dynamically adjusting focus. When tracking moving targets or scanning dense text, oculomotor control relies on three interlocking systems: rapid saccadic jumps, smooth pursuit tracking, and binocular convergence.\n\nControlled clinical trials in optometric vision science highlight that structured, progressive visual tracking and eye-teaming exercises support endurance, visual comfort, and smoother fixation transitions.\n\nPractical Routine: Combining Teleportation Saccades, Zig-Zag Smooth Pursuit, and Multiple Object Tracking builds a balanced 3-minute daily eye-teaming workout.',
      citations: [
        cite(
          'The scientific basis for and efficacy of optometric vision therapy in nonstrabismic accommodative and vergence disorders',
          'Ciuffreda KJ',
          'Optometry and Vision Science',
          2002
        ),
        cite(
          'Randomized Clinical Trial of Treatments for Symptomatic Convergence Insufficiency in Children',
          'Convergence Insufficiency Treatment Trial Study Group (Scheiman M, et al.)',
          'Archives of Ophthalmology',
          2008
        ),
      ],
      is_pro_only: true,
      is_published: true,
      sort_order: 3,
      author_id: adminId,
      created_at: daysAgoIso(23),
      updated_at: daysAgoIso(23),
    },
    {
      id: '40000000-0000-4000-8000-000000000004',
      slug: 'ocular-anatomy-extraocular-and-ciliary-muscles',
      title: 'Ocular Anatomy: How the 6 Extraocular & Ciliary Muscles Work',
      category: 'anatomy',
      summary:
        'A clear anatomical reference explaining how six external muscles steer gaze while internal ciliary fibers adjust near-to-far focusing.',
      body_markdown:
        'Every eye movement is orchestrated by six extraocular muscles—four rectus muscles (superior, inferior, medial, lateral) and two oblique muscles (superior and inferior). Together they execute high-velocity saccades (up to 700 degrees/second) and ultra-smooth pursuit tracking.\n\nInside the eye, the ring-shaped ciliary muscle adjusts tension on the zonular fibers supporting the crystalline lens. Near viewing contracts the ciliary body, while distant viewing relaxes it. Alternating gaze directions and viewing distances through gentle eye yoga keeps both systems agile and comfortable.\n\nNote: Eye training supports dynamic coordination, comfort, and fatigue relief; it does not reshape the eyeball or replace optical prescriptions.',
      citations: [
        cite(
          'The Neurology of Eye Movements (5th Edition)',
          'Leigh RJ, Zee DS',
          'Oxford University Press',
          2015
        ),
        cite(
          'Accommodation: Mechanism and Measurement',
          'Glasser A',
          'Ophthalmology Clinics of North America / Vision Research',
          2006
        ),
      ],
      is_pro_only: false,
      is_published: true,
      sort_order: 4,
      author_id: adminId,
      created_at: daysAgoIso(22),
      updated_at: daysAgoIso(22),
    },
    {
      id: '40000000-0000-4000-8000-000000000005',
      slug: 'viewing-distance-posture-and-screen-geometry',
      title: 'Viewing Distance, Gaze Angle & Monitor Ergonomics Research',
      category: 'ergonomics',
      summary:
        'Why maintaining 50–70 cm viewing distance and a slightly downward gaze angle cuts ocular surface exposure and visual fatigue.',
      body_markdown:
        'Ergonomic field studies consistently show that holding phones closer than 30–35 cm or positioning monitors above eye level dramatically amplifies visual fatigue. Looking upward widens the palpebral fissure (eyelid opening), exposing up to 30% more corneal surface area to dry indoor air.\n\nPositioning the top of your primary display slightly below eye level (10°–20° downward gaze) at roughly an arm’s length (50–70 cm) allows your eyelids to naturally shield more of the tear film while reducing neck and accommodative load.\n\nPractical Checklist: Keep matte anti-glare lighting perpendicular to screens, enlarge text rather than leaning closer, and log daily screen hours in the Comfort Log.',
      citations: [
        cite(
          'Viewing distance and eyestrain symptoms with prolonged viewing of smartphones',
          'Long J, Cheung R, Duong S, Paynter R, Asper L',
          'Clinical and Experimental Optometry',
          2017
        ),
        cite(
          'Management of digital eye strain',
          'Coles-Brennan C, Sulley A, Young G',
          'Clinical and Experimental Optometry',
          2019
        ),
        cite(
          'Preferred position of visual displays relative to the eyes: a field study of visual strain and individual differences',
          'Jaschinski W, Heuer H, Kylian H',
          'Ergonomics',
          1998
        ),
      ],
      is_pro_only: false,
      is_published: true,
      sort_order: 5,
      author_id: adminId,
      created_at: daysAgoIso(21),
      updated_at: daysAgoIso(21),
    },
    {
      id: '40000000-0000-4000-8000-000000000006',
      slug: 'meibomian-gland-lipid-layer-and-blink-exercises',
      title: 'Blink Exercises & Tear-Film Lipid Stability in Screen Users',
      category: 'blink_science',
      summary:
        'Clinical evidence showing how brief intentional squeeze-blink sequences improve blink completeness and tear breakup stability.',
      body_markdown:
        'Recent clinical trials investigating structured blinking exercises—closing the eyes gently, holding a soft 2-second squeeze, relaxing, and reopening—found significant improvements in complete blink ratio and tear-film lipid layer uniformity within weeks of daily practice.\n\nUnlike harsh squinting, a calm, deliberate squeeze engages the orbicularis oculi muscle evenly across the tarsal plates, gently expressing clear meibum onto the ocular surface without straining surrounding facial muscles.\n\nSafety Tip: Keep continuous blink-coaching drills brief (1–5 minutes max) and stop immediately if you feel any ocular irritation.',
      citations: [
        cite(
          'Effect of Blinking Exercises on Blinking Pattern and Ocular Surface Comfort',
          'Kim AD, Muntz A, Lee J, Wang MTM, Craig JP',
          'Contact Lens and Anterior Eye / Cornea',
          2021
        ),
        cite(
          'Impact of blinking on ocular surface and tear film parameters',
          'Wang MTM, Tien L, Han A, et al.',
          'The Ocular Surface',
          2018
        ),
      ],
      is_pro_only: false,
      is_published: true,
      sort_order: 6,
      author_id: adminId,
      created_at: daysAgoIso(20),
      updated_at: daysAgoIso(20),
    },
    {
      id: '40000000-0000-4000-8000-000000000007',
      slug: 'saccades-smooth-pursuit-and-sports-vision',
      title: 'Saccades, Smooth Pursuit & Visual Reaction Speed Training',
      category: 'training_guide',
      summary:
        'How structured digital saccade and smooth-pursuit drills build faster visual target acquisition and hand-eye reaction timing.',
      body_markdown:
        'Sports vision and cognitive-motor research demonstrates that visual reaction speed can be trained through systematic saccadic target jumps, peripheral awareness drills, and smooth pursuit tracking. Faster oculomotor lock-on frees precious milliseconds for decision-making in driving, racket sports, and rapid screen workflows.\n\nTherapiStrain’s Teleportation Saccades, 12-Point Clock Sweep, and Figure-8 Infinity Flow drills translate these lab protocols into 45–60 second interactive sessions with live millisecond reaction telemetry.\n\nTraining Tip: Start at Gentle (0.75x) or Standard (1.0x) speed focusing on 95%+ accuracy before increasing tempo to Brisk (1.35x) or Pro Reflex (1.7x).',
      citations: [
        cite(
          'Sports vision training: A review of the state-of-the-art in digital training techniques',
          'Appelbaum LG, Erickson G',
          'International Review of Sport and Exercise Psychology',
          2018
        ),
        cite(
          'Looking and Acting: Vision and Eye Movements in Natural Behaviour',
          'Land MF, Tatler BW',
          'Oxford University Press',
          2009
        ),
      ],
      is_pro_only: false,
      is_published: true,
      sort_order: 7,
      author_id: adminId,
      created_at: daysAgoIso(19),
      updated_at: daysAgoIso(19),
    },
    {
      id: '40000000-0000-4000-8000-000000000008',
      slug: 'multiple-object-tracking-and-peripheral-attention',
      title: 'Multiple Object Tracking (MOT) & Peripheral Field Awareness',
      category: 'training_guide',
      summary:
        'How tracking multiple independent moving targets strengthens divided visual attention and dynamic peripheral awareness.',
      body_markdown:
        'Originally introduced in cognitive vision science by Pylyshyn and Storm (1988) and expanded into dynamic athletic training by Faubert & Sidebottom (2012), Multiple Object Tracking (MOT) challenges the visual system to maintain simultaneous spatial indices across moving targets amid identical distractors.\n\nPairing MOT with central-anchor Peripheral Awareness drills encourages soft, wide-field visual attention instead of tunnel-vision staring—helping users maintain situational awareness and comfortable visual stamina.\n\nTry It: Schedule MOT Skills and Peripheral Awareness twice a week inside your Weekly Vision Plan.',
      citations: [
        cite(
          'Perceptual-Cognitive Training of Athletes',
          'Faubert J, Sidebottom L',
          'Journal of Clinical Sport Psychology',
          2012
        ),
        cite(
          'Tracking multiple independent targets: Evidence for a parallel tracking mechanism',
          'Pylyshyn ZW, Storm RW',
          'Spatial Vision',
          1988
        ),
      ],
      is_pro_only: false,
      is_published: true,
      sort_order: 8,
      author_id: adminId,
      created_at: daysAgoIso(18),
      updated_at: daysAgoIso(18),
    },
    {
      id: '40000000-0000-4000-8000-000000000009',
      slug: 'color-vision-science-cones-and-cvd-axes',
      title: 'Color Vision Science: L/M/S Cones, Protan, Deutan & Tritan Axes',
      category: 'research',
      summary:
        'Peer-reviewed overview of human trichromatic cone opsins, red-green vs. blue-yellow confusion lines, Ishihara plates, and hue ordering.',
      body_markdown:
        'Human color perception arises from three classes of retinal cone photoreceptors tuned to Long (L, red-shifted), Medium (M, green-shifted), and Short (S, blue-shifted) wavelengths. Variations in the L- or M-opsin genes on the X chromosome account for the majority of inherited red-green color vision differences (Protan and Deutan axes, affecting roughly 8% of males and 0.5% of females worldwide), whereas S-cone variations define the rarer blue-yellow Tritan axis.\n\nPseudoisochromatic mosaics (such as Ishihara-style dot plates) vary dot size and luminance so only chromatic contrast reveals the embedded figure, while arrangement tasks (like Farnsworth-Munsell hue ordering) explore subtle chromatic discrimination along specific confusion lines.\n\nWellness Note: TherapiStrain’s Color Blindness games are educational chromatic-contrast and awareness drills—not a clinical diagnostic test or medical treatment. Always consult a licensed optometrist for formal color-vision assessment.',
      citations: [
        cite(
          'Worldwide prevalence of red-green color deficiency',
          'Birch J',
          'Journal of the Optical Society of America A',
          2012
        ),
        cite(
          'The genetics of normal and defective color vision',
          'Neitz J, Neitz M',
          'Vision Research',
          2011
        ),
        cite(
          'Colour vision deficiency',
          'Simunovic MP',
          'Eye (London)',
          2010
        ),
      ],
      is_pro_only: true,
      is_published: true,
      sort_order: 9,
      author_id: adminId,
      created_at: daysAgoIso(17),
      updated_at: daysAgoIso(17),
    },
    {
      id: '40000000-0000-4000-8000-000000000010',
      slug: 'dichoptic-stimulation-and-binocular-coordination',
      title: 'Dichoptic Visual Tasks & Binocular Coordination Research',
      category: 'research',
      summary:
        'A research synthesis on red/cyan dichoptic contrast tasks, binocular fusion timing, and perceptual learning in vision science.',
      body_markdown:
        'Dichoptic tasks present complementary visual elements (such as crimson and cyan channels) that encourage coordinated binocular input rather than single-eye dominance. In peer-reviewed vision science literature, dichoptic motion and fusion tasks have been extensively studied to understand how the visual cortex integrates signals from both eyes under dynamic conditions.\n\nIn TherapiStrain Pro, Dichoptic Orbit Chase and the optional Red/Cyan tint overlay on 3D Depth & Focus Shift provide accessible wellness drills focused on smooth binocular alignment timing and visual coordination endurance.\n\nReminder: Clinical binocular disorders require individualized evaluation by a licensed eye care specialist.',
      citations: [
        cite(
          'A new binocular approach to the treatment of amblyopia in adults well beyond the critical period of visual development',
          'Hess RF, Mansouri B, Thompson B',
          'Restorative Neurology and Neuroscience',
          2010
        ),
        cite(
          'Stereopsis and amblyopia: A mini-review',
          'Levi DM, Knill DC, Bavelier D',
          'Vision Research',
          2015
        ),
      ],
      is_pro_only: true,
      is_published: true,
      sort_order: 10,
      author_id: adminId,
      created_at: daysAgoIso(16),
      updated_at: daysAgoIso(16),
    },
    {
      id: '40000000-0000-4000-8000-000000000011',
      slug: 'perceptual-learning-contrast-sensitivity-and-speed',
      title: 'Perceptual Learning, Contrast Sensitivity & Visual Processing Speed',
      category: 'research',
      summary:
        'How repeated structured visual discrimination practice sharpens contrast sensitivity, crowding resistance, and neural processing speed.',
      body_markdown:
        'Visual perceptual learning refers to measurable gains in visual task performance—such as contrast discrimination, orientation scanning, and rapid spatial recall—following structured repetition. Decades of psychophysics research show that adult visual pathways retain meaningful neural plasticity for processing speed and signal-to-noise extraction.\n\nDrills such as Contrast Rhythm Pulse, Dynamic Tile Scan, Flash Visual Memory, and Rapid Sequence Matrix apply progressive contrast and timing challenges to keep visual attention sharp without exhausting the eyes.\n\nKey Principle: Short, consistent daily sessions (3–5 minutes) outperform rare marathon sessions for sustained visual comfort and focus.',
      citations: [
        cite(
          'Making perceptual learning practical to improve visual functions',
          'Polat U',
          'Vision Research',
          2009
        ),
        cite(
          'Perceptual learning in Vision Research',
          'Sagi D',
          'Vision Research',
          2011
        ),
        cite(
          'Visual Perceptual Learning and Models',
          'Dosher B, Lu ZL',
          'Annual Review of Vision Science',
          2017
        ),
      ],
      is_pro_only: true,
      is_published: true,
      sort_order: 11,
      author_id: adminId,
      created_at: daysAgoIso(15),
      updated_at: daysAgoIso(15),
    },
    {
      id: '40000000-0000-4000-8000-000000000012',
      slug: 'blue-light-circadian-rhythm-and-digital-eye-strain-evidence',
      title: 'Blue Light, Circadian Rhythm & Digital Eye Strain: Clinical Trial Review',
      category: 'research',
      summary:
        'Separating myths from systematic reviews on blue-light filters, evening screen melatonin suppression, glare, and real ergonomic fixes.',
      body_markdown:
        'A landmark 2023 Cochrane systematic review analyzing 17 randomized controlled trials concluded that blue-light-filtering lenses showed no clear short-term advantage over standard lenses for reducing daytime digital eye strain. Instead, the primary drivers of screen fatigue remain sustained near focus, glare, poor contrast, and reduced incomplete blinking.\n\nWhere short-wavelength evening light DOES matter is circadian physiology: bright blue-enriched screens within 1–2 hours of bedtime can delay melatonin onset and shift sleep timing.\n\nEvidence-Backed Takeaway: For daytime comfort, prioritize 20-20-20 focus resets, complete blinking, proper viewing distance, and dark/low-glare themes like TherapiStrain. For evening sleep quality, dim display brightness and enable warm night-shift color temperatures after sunset.',
      citations: [
        cite(
          'Blue-light filtering spectacle lenses for visual performance, sleep, and macular health in adults',
          'Singh S, Keller PR, Busija L, McMillan P, Makrai E, Lawrenson JG, Hull CC, Downie LE',
          'Cochrane Database of Systematic Reviews',
          2023
        ),
        cite(
          'A double-blind test of blue-blocking filters on symptoms of digital eye strain',
          'Rosenfield M, Li RT, Kirsch NT',
          'Work / Optometry and Vision Science',
          2020
        ),
        cite(
          'Evening use of light-emitting eReaders negatively affects sleep, circadian timing, and next-morning alertness',
          'Chang AM, Aeschbach D, Duffy JF, Czeisler CA',
          'Proceedings of the National Academy of Sciences (PNAS)',
          2015
        ),
      ],
      is_pro_only: true,
      is_published: true,
      sort_order: 12,
      author_id: adminId,
      created_at: daysAgoIso(14),
      updated_at: daysAgoIso(14),
    },
    {
      id: '40000000-0000-4000-8000-000000000013',
      slug: 'retinal-photoreceptors-rods-cones-and-fovea',
      title: 'Inside the Retina: Rods, Cones, Macula & Fovea Explained',
      category: 'anatomy',
      summary:
        'How roughly 120 million rods and 6 million cones transform light photons into crisp central detail, color, and motion signals.',
      body_markdown:
        'Lining the back of the eye, the retina is a thin multi-layered extension of the central nervous system. Photons pass through the inner retinal layers to reach two specialized families of photoreceptor cells:\n\n• Rods (~120 million): Concentrated in the mid-periphery, rods are exquisitely sensitive to dim light and motion, powering night vision and wide-field awareness.\n• Cones (~6 million): Densely packed in the central macula and fovea, L-, M-, and S-cones deliver sharp high-acuity reading detail and rich color perception.\n\nFrom photoreceptors, electrical signals flow through bipolar and horizontal cells to retinal ganglion cells, whose ~1.2 million axons bundle together to form the optic nerve.',
      citations: [
        cite(
          'Human photoreceptor topography',
          'Curcio CA, Sloan KR, Kalina RE, Hendrickson AE',
          'Journal of Comparative Neurology',
          1990
        ),
        cite(
          'Webvision: The Organization of the Retina and Visual System — Photoreceptors',
          'Kolb H',
          'University of Utah Health Sciences Center / NCBI Bookshelf',
          2012
        ),
      ],
      is_pro_only: false,
      is_published: true,
      sort_order: 13,
      author_id: adminId,
      created_at: daysAgoIso(13),
      updated_at: daysAgoIso(13),
    },
    {
      id: '40000000-0000-4000-8000-000000000014',
      slug: 'optical-components-cornea-lens-and-visual-cortex',
      title: 'Optical Components of the Eye: Cornea, Iris, Lens & Brain Pathway',
      category: 'anatomy',
      summary:
        'Follow the complete optical journey of light from the transparent cornea and pupil aperture to the primary visual cortex (V1).',
      body_markdown:
        'Clear vision starts with precise refraction through two curved optical surfaces:\n\n1. The Cornea: The crystal-clear front dome supplies roughly two-thirds (~43 diopters) of the eye’s total focusing power.\n2. The Iris & Pupil: Smooth sphincter and dilator muscles continuously adjust pupil diameter (2–8 mm) to balance brightness and depth of field.\n3. The Crystalline Lens: Suspended behind the iris, this flexible optical element fine-tunes focus between near text and distant horizons.\n\nOnce focused onto the retina, signals travel via the optic nerve and optic chiasm to the lateral geniculate nucleus (LGN) and primary visual cortex (V1) at the back of the brain—where edges, depth, color, and motion are assembled into conscious sight.',
      citations: [
        cite(
          'Receptive fields, binocular interaction and functional architecture in the cat’s visual cortex',
          'Hubel DH, Wiesel TN',
          'The Journal of Physiology',
          1962
        ),
        cite(
          'Optics of the Human Eye',
          'Atchison DA, Smith G',
          'Butterworth-Heinemann / Elsevier',
          2000
        ),
      ],
      is_pro_only: false,
      is_published: true,
      sort_order: 14,
      author_id: adminId,
      created_at: daysAgoIso(12),
      updated_at: daysAgoIso(12),
    },
    {
      id: '40000000-0000-4000-8000-000000000015',
      slug: 'tear-film-layers-and-ocular-surface-anatomy',
      title: 'The 3-Layer Tear Film & Ocular Surface Anatomy',
      category: 'anatomy',
      summary:
        'Why the cornea relies on a microscopic lipid, aqueous, and mucin tear barrier for smooth optics and all-day visual comfort.',
      body_markdown:
        'Even a microscopic dry spot on the cornea scatters incoming light and triggers blurry, tired vision. To stay optically smooth and nourished, the front of the eye relies on a delicate three-component tear film:\n\n• Outer Lipid Layer: Secreted by meibomian glands in the upper and lower eyelids; forms an ultra-thin seal that slows evaporation.\n• Middle Aqueous Layer: Produced by the lacrimal gland; delivers oxygen, nutrients, and antimicrobial protection to the avascular cornea.\n• Inner Mucin Layer: Anchors the watery layer evenly across the corneal epithelium.\n\nEvery complete blink acts like a gentle optical windshield wiper, redistributing all three layers smoothly across the corneal dome.',
      citations: [
        cite(
          'TFOS DEWS II Tear Film Report',
          'Willcox MDP, Argüeso P, Georgiev GA, et al.',
          'The Ocular Surface',
          2017
        ),
        cite(
          'TFOS DEWS II Pathophysiology Report',
          'Bron AJ, de Paiva CS, Chauhan SK, et al.',
          'The Ocular Surface',
          2017
        ),
      ],
      is_pro_only: false,
      is_published: true,
      sort_order: 15,
      author_id: adminId,
      created_at: daysAgoIso(11),
      updated_at: daysAgoIso(11),
    },
  ];
}
