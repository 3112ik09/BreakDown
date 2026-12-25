import type { ObjectDef } from '../types/object'

/**
 * Ceiling Fan (capacitor induction motor) — adapted from RebuildIt
 * with electrical safety banner, cutaway rotor, and remove-capacitor fault simulation.
 */
export const CEILING_FAN: ObjectDef = {
  id: 'ceiling_fan',
  name: { en: 'Ceiling Fan', hi: 'छत का पंखा', hinglish: 'Ceiling Fan' },
  blurb: {
    en: 'Turning single-phase electricity into a cool breeze.',
    hi: 'सिंगल-फेज़ बिजली से ठंडी हवा कैसे बनती है।',
    hinglish: 'Single-phase bijli se thandi hawa kaise banti hai.',
  },
  icon: '🪭',
  source: 'verified',
  isElectrical: true,
  available: true,
  concepts: {
    en: ['Electromagnetism', 'Induction Motor', 'Capacitor Phase Shift', 'Newton’s 3rd Law'],
    hi: ['विद्युतचुंबकत्व', 'प्रेरण मोटर', 'कैपेसिटर फेज़ शिफ्ट', 'न्यूटन का तीसरा नियम'],
    hinglish: ['Electromagnetism', 'Induction Motor', 'Capacitor Phase Shift', 'Newton’s 3rd Law'],
  },
  layout: {
    offset: [0, -0.45, 0],
    assembled: { dist: 5.8, y: 0.25, theta: 0.25, phi: 1.18 },
    exploded: { dist: 7.2, y: 0.2, theta: 0.22, phi: 1.22 },
    cutaway: { dist: 4.8, y: 0.25, theta: 0.14, phi: 1.26 },
    working: { dist: 6.2, y: -0.22, theta: 0.25, phi: 1.24 },
  },
  cycle: [
    {
      partId: 'capacitor',
      viz: {
        kind: 'current',
        path: [
          [0, 1.55, 0],
          [0, 0.95, 0],
          [0.33, 0.9, 0],
          [0.33, 0.64, 0],
        ],
      },
      text: {
        en: 'Mains current reaches the capacitor, which sends a phase-shifted second current to the starting winding.',
        hi: 'मेन्स करंट कैपेसिटर तक पहुँचता है, जो स्टार्टिंग वाइंडिंग को अलग समय (फेज़) का दूसरा करंट भेजता है।',
        hinglish: 'Mains current capacitor tak pahunchta hai, jo starting winding ko phase-shifted doosra current bhejta hai.',
      },
    },
    {
      partId: 'stator',
      viz: { kind: 'field', at: [0, 0.35, 0], radius: 0.62, spin: true },
      text: {
        en: 'Two out-of-step currents in the copper stator windings combine to create a rotating magnetic field.',
        hi: 'ताँबे की स्टेटर वाइंडिंग में दो अलग-समय के करंट मिलकर घूमता चुंबकीय क्षेत्र बनाते हैं।',
        hinglish: 'Copper stator windings mein do out-of-step currents milkar rotating magnetic field banate hain.',
      },
    },
    {
      partId: 'rotor',
      viz: { kind: 'spin', at: [0, 0.35, 0], axis: 'y', radius: 0.78 },
      text: {
        en: 'The rotating magnetic field induces currents in the outer rotor, dragging it round and round.',
        hi: 'घूमता चुंबकीय क्षेत्र बाहरी रोटर में करंट प्रेरित करता है और उसे अपने साथ घुमाता है।',
        hinglish: 'Rotating magnetic field outer rotor mein current induce karke usse ghumata hai.',
      },
    },
    {
      partId: 'blades',
      viz: {
        kind: 'force',
        arrows: [
          { at: [0.95, 0.16, 0], dir: [0, -1, 0], color: '#5ee6b0', scale: 0.85 },
          { at: [-0.95, 0.16, 0], dir: [0, -1, 0], color: '#5ee6b0', scale: 0.85 },
        ],
      },
      text: {
        en: 'Tilted blades slice air and push it downward; by Newton’s 3rd law, the air pushes equally upward on the blades.',
        hi: 'तिरछी पंखुड़ियाँ हवा को नीचे धकेलती हैं; न्यूटन के तीसरे नियम से हवा भी उन्हें उतना ही ऊपर धकेलती है।',
        hinglish: 'Tilted blades hawa ko neeche push karti hain; Newton ke 3rd law se hawa unhe upar push karti hai.',
      },
    },
  ],
  parts: [
    {
      id: 'canopy',
      shape: 'fan_canopy',
      name: { en: 'Canopy', hi: 'कैनोपी (ढक्कन)', hinglish: 'Canopy' },
      material: 'plastic',
      color: '#f4f4f6',
      position: [0, 1.6, 0],
      explodeOffset: [0, 0.72, 0],
      cuttable: true,
      job: {
        en: 'Covers the ceiling hook and hides the wiring connections neatly.',
        hi: 'छत के हुक और बिजली के तारों के जोड़ को सुरक्षित ढकती है।',
        hinglish: 'Ceiling hook aur wiring connections ko safely cover karti hai.',
      },
      scienceFact: {
        en: 'The ceiling hook underneath balances the downward pull of gravity with equal upward tension.',
        hi: 'इसके नीचे लगा छत का हुक गुरुत्वाकर्षण के खिंचाव को बराबर ऊपर के तनाव से संतुलित करता है।',
        hinglish: 'Ceiling hook gravity ke downward pull ko equal upward tension se balance karta hai.',
      },
    },
    {
      id: 'downrod',
      shape: 'fan_downrod',
      name: { en: 'Downrod', hi: 'डाउनरोड (छड़)', hinglish: 'Downrod' },
      material: 'steel',
      color: '#9aa4b2',
      position: [0, 1.0, 0],
      explodeOffset: [-0.85, 0.3, 0.1],
      job: {
        en: 'Hangs the fan below the ceiling so air can flow smoothly in from above.',
        hi: 'पंखे को छत से थोड़ा नीचे टाँगती है ताकि ऊपर से हवा आसानी से आ सके।',
        hinglish: 'Fan ko ceiling se thoda neeche hang karti hai taaki upar se hawa aa sake.',
      },
      scienceFact: {
        en: 'Without this inlet gap above the blades, the fan starves of air and moves almost no breeze.',
        hi: 'पंखुड़ियों के ऊपर यह खाली जगह न हो तो पंखे को हवा नहीं मिलती और बहुत कम हवा आती है।',
        hinglish: 'Upar gap na ho toh fan ko inlet air nahi milti aur bahut kam hawa aati hai.',
      },
    },
    {
      id: 'stator',
      shape: 'fan_stator',
      name: { en: 'Copper Stator', hi: 'ताँबे का स्टेटर', hinglish: 'Copper Stator' },
      material: 'copper',
      color: '#c8743a',
      position: [0, 0.35, 0],
      explodeOffset: [-0.95, -0.12, 0.15],
      job: {
        en: 'Fixed copper coils in the center that turn into an electromagnet when powered.',
        hi: 'बीच में लगी ताँबे की स्थिर कुंडलियाँ, जो बिजली मिलने पर विद्युतचुंबक बन जाती हैं।',
        hinglish: 'Center mein fixed copper coils jo current milte hi electromagnet ban jaati hain.',
      },
      scienceFact: {
        en: 'Current flowing through a coil creates a magnetic field around it (Electromagnetism, NCERT Class 10).',
        hi: 'तार की कुंडली में बहता करंट चुंबकीय क्षेत्र बनाता है (विद्युतचुंबकत्व, NCERT कक्षा 10)।',
        hinglish: 'Coil mein current flow hone se magnetic field banti hai (Electromagnetism, Class 10).',
      },
    },
    {
      id: 'rotor',
      shape: 'fan_rotor',
      name: { en: 'Outer Rotor', hi: 'बाहरी रोटर', hinglish: 'Outer Rotor' },
      material: 'steel',
      color: '#9aa4b2',
      position: [0, 0.35, 0],
      explodeOffset: [0.95, -0.12, 0.1],
      cuttable: true,
      spinAxis: 'y',
      job: {
        en: 'The outer metal drum that spins around the stator and carries the blades.',
        hi: 'स्टेटर के चारों ओर घूमने वाला धातु का खोल, जिस पर पंखुड़ियाँ कसी होती हैं।',
        hinglish: 'Stator ke around ghumne wala metal drum jis par blades lage hote hain.',
      },
      scienceFact: {
        en: 'A changing magnetic field induces currents in the rotor, which feel a magnetic force and spin it (Induction motor).',
        hi: 'बदलता चुंबकीय क्षेत्र रोटर में करंट प्रेरित करता है और चुंबकीय बल उसे घुमा देता है (प्रेरण मोटर)।',
        hinglish: 'Changing magnetic field rotor mein current induce karta hai aur magnetic force usse ghumata hai.',
      },
    },
    {
      id: 'capacitor',
      shape: 'fan_capacitor',
      name: { en: 'Start Capacitor', hi: 'कैपेसिटर (संधारित्र)', hinglish: 'Start Capacitor' },
      material: 'plastic',
      color: '#ffb547',
      position: [0.33, 0.64, 0],
      explodeOffset: [0.95, 0.45, 0.3],
      job: {
        en: 'Gives single-phase AC motors the 90° phase kick needed to start spinning on their own.',
        hi: 'सिंगल-फेज़ मोटर को खुद से घूमना शुरू करने के लिए 90° फेज़ का धक्का देता है।',
        hinglish: 'Single-phase motor ko khud start hone ke liye 90° phase shift kick deta hai.',
      },
      scienceFact: {
        en: 'Single-phase AC alone only shakes back and forth; a capacitor shifts the second coil’s timing by ~90° so the magnetic field rotates.',
        hi: 'सिंगल-फेज़ AC अकेले सिर्फ़ आगे-पीछे हिलता है; कैपेसिटर दूसरी कुंडली का समय 90° बदलकर क्षेत्र को घुमा देता है।',
        hinglish: 'Capacitor doosri coil ka phase ~90° shift kar deta hai taaki magnetic field ghum sake.',
      },
      onRemove: {
        question: {
          en: 'What happens to a ceiling fan if you remove the capacitor?',
          hi: 'अगर छत के पंखे से कैपेसिटर हटा दें तो क्या होगा?',
          hinglish: 'Agar ceiling fan se capacitor hata dein toh kya hoga?',
        },
        options: {
          en: [
            'The motor hums and vibrates, but cannot start spinning on its own',
            'The fan spins twice as fast',
            'The blades detach',
          ],
          hi: [
            'मोटर गुनगुनाएगी और काँपेगी, पर खुद से घूमना शुरू नहीं होगी',
            'पंखा दोगुनी तेज़ी से घूमेगा',
            'पंखुड़ियाँ खुल जाएँगी',
          ],
          hinglish: [
            'Motor hum karegi aur vibrate hogi, par khud start nahi hogi',
            'Fan double speed se ghumega',
            'Blades nikal jaayenge',
          ],
        },
        correctIndex: 0,
        result: {
          en: 'The classic ceiling fan fault! Without the capacitor’s phase shift, the magnetic field only pulses back and forth—the motor hums and jitters without starting.',
          hi: 'पंखे की सबसे आम ख़राबी! कैपेसिटर के बिना चुंबकीय क्षेत्र घूम नहीं पाता—मोटर बस गुनगुनाती और काँपती रहती है।',
          hinglish: 'Classic fan fault! Capacitor ke bina rotating field nahi banti—motor sirf hum aur jitter karti hai, start nahi hoti.',
        },
        effect: 'no_start',
      },
    },
    {
      id: 'blades',
      shape: 'fan_blades',
      name: { en: 'Tilted Blades', hi: 'तिरछी पंखुड़ियाँ', hinglish: 'Tilted Blades' },
      material: 'steel',
      color: '#7cc4ff',
      position: [0, 0.2, 0],
      explodeOffset: [0, -0.78, 0],
      spinAxis: 'y',
      job: {
        en: 'Three angled wings bolted to the rotor that push a steady column of air downward.',
        hi: 'रोटर पर लगी तीन तिरछी पंखुड़ियाँ जो हवा को लगातार नीचे की ओर धकेलती हैं।',
        hinglish: 'Rotor par lagi teen angled blades jo hawa ko neeche push karti hain.',
      },
      scienceFact: {
        en: 'Newton’s 3rd Law: the pitched blades push air downward, and the air pushes back equally upward on the blades.',
        hi: 'न्यूटन का तीसरा नियम: तिरछी पंखुड़ियाँ हवा नीचे धकेलती हैं, तो हवा भी उन्हें उतना ही ऊपर धकेलती है।',
        hinglish: 'Newton’s 3rd Law: tilted blades hawa neeche push karti hain, hawa unhe upar push karti hai.',
      },
    },
  ],
}
