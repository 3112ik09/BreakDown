import type { ObjectDef } from '../types/object'

/**
 * Torch (flashlight) — adapted from RebuildIt with half-section cutaway
 * and remove-the-switch circuit-break simulation.
 */
export const TORCH: ObjectDef = {
  id: 'torch',
  name: { en: 'Torch', hi: 'टॉर्च', hinglish: 'Torch' },
  blurb: {
    en: 'The simplest complete circuit you can hold.',
    hi: 'सबसे सरल पूरा परिपथ, जो हाथ में पकड़ा जा सके।',
    hinglish: 'Sabse simple complete circuit jo haath mein pakda ja sake.',
  },
  icon: '🔦',
  source: 'verified',
  isElectrical: false,
  available: true,
  concepts: {
    en: ['Closed Circuits', 'Cells in Series', 'Heating Effect of Current', 'Reflection'],
    hi: ['बंद परिपथ', 'श्रेणी में सेल', 'धारा का ऊष्मीय प्रभाव', 'परावर्तन'],
    hinglish: ['Closed Circuits', 'Cells in Series', 'Heating Effect', 'Reflection'],
  },
  layout: {
    offset: [0, 0.05, 0],
    assembled: { dist: 5.4, y: 0.0, theta: 0.32, phi: 1.34 },
    exploded: { dist: 7.2, y: 0.05, theta: 0.28, phi: 1.32 },
    cutaway: { dist: 5.0, y: 0.0, theta: 0.12, phi: 1.42 },
    working: { dist: 5.8, y: -0.32, theta: 0.24, phi: 1.38 },
  },
  cycle: [
    {
      partId: 'switch',
      viz: {
        kind: 'current',
        path: [
          [0.26, -0.5, 0],
          [0.26, -0.18, 0],
          [0.26, 0.35, 0],
        ],
      },
      text: {
        en: 'You slide the switch closed. Until now there was an air gap, and a gap stops current everywhere in the loop.',
        hi: 'आप स्विच बंद करते हैं। अब तक सर्किट में खाली जगह थी, और खाली जगह पूरे लूप में करंट रोक देती है।',
        hinglish: 'Tum switch slide karke close karte ho. Pehle air gap tha, aur gap poore loop mein current rok deta hai.',
      },
    },
    {
      partId: 'batteries',
      viz: {
        kind: 'current',
        path: [
          [0, -0.85, 0],
          [0, -0.4, 0],
          [0, 0.1, 0],
          [0, 0.6, 0],
        ],
      },
      text: {
        en: 'Two 1.5 V cells stacked in series add up to 3 V, pushing electric current around the closed loop.',
        hi: 'श्रेणी में लगे दो 1.5 V सेल मिलकर 3 V देते हैं और पूरे बंद परिपथ में करंट दौड़ाते हैं।',
        hinglish: 'Series mein lage do 1.5 V cells milkar 3 V dete hain aur poore circuit mein current bhejte hain.',
      },
    },
    {
      partId: 'bulb',
      viz: { kind: 'field', at: [0, 0.78, 0], radius: 0.32, color: '#ffd890' },
      text: {
        en: 'The thin filament has high resistance. Current heats it at rate I²R until it glows bright white.',
        hi: 'पतले फ़िलामेंट का प्रतिरोध अधिक होता है। करंट इसे I²R की दर से गर्म कर सफ़ेद चमका देता है।',
        hinglish: 'Patle filament ka resistance high hota hai. Current isse I²R rate se garam karke white glow kar deta hai.',
      },
    },
    {
      partId: 'reflector',
      viz: {
        kind: 'force',
        arrows: [
          { at: [-0.22, 0.62, 0], dir: [-0.2, 1, 0], color: '#ffd890', scale: 0.85 },
          { at: [0.22, 0.62, 0], dir: [0.2, 1, 0], color: '#ffd890', scale: 0.85 },
        ],
      },
      text: {
        en: 'The parabolic reflector catches light going sideways and bounces it forward into a straight beam.',
        hi: 'परवलय दर्पण चारों ओर जाती रोशनी को पकड़कर आगे की ओर सीधी किरण बना देता है।',
        hinglish: 'Parabolic reflector side mein jaati light pakad kar seedhi beam bana deta hai.',
      },
    },
  ],
  parts: [
    {
      id: 'casing',
      shape: 'torch_casing',
      name: { en: 'Outer Casing', hi: 'बाहरी खोल (केसिंग)', hinglish: 'Outer Casing' },
      material: 'plastic',
      color: '#334155',
      position: [0, -0.05, 0],
      explodeOffset: [-1.1, 0.05, 0],
      cuttable: true,
      job: {
        en: 'Protects the cells and wires while holding the switch and reflector in alignment.',
        hi: 'सेल और तारों की सुरक्षा करता है और स्विच व परावर्तक को सही जगह रखता है।',
        hinglish: 'Cells aur wires ko protect karta hai aur sabko align rakhta hai.',
      },
      scienceFact: {
        en: 'Plastic is an electrical insulator, so it keeps your hand safely separated from the metal circuit strip inside.',
        hi: 'प्लास्टिक विद्युत का कुचालक है, इसलिए यह तुम्हारे हाथ को अंदर की धातु पट्टी से सुरक्षित रखता है।',
        hinglish: 'Plastic ek insulator hai, isliye andar ki metal strip se haath safe rehta hai.',
      },
    },
    {
      id: 'spring',
      shape: 'torch_spring',
      name: { en: 'Spring Contact', hi: 'स्प्रिंग संपर्क', hinglish: 'Spring Contact' },
      material: 'steel',
      color: '#9aa4b2',
      position: [0, -0.88, 0],
      explodeOffset: [-0.15, -0.78, 0.1],
      job: {
        en: 'Presses the cells firmly upward so the electrical contact never loosens.',
        hi: 'सेलों को ऊपर की ओर दबाए रखता है ताकि विद्युत संपर्क कभी ढीला न पड़े।',
        hinglish: 'Cells ko upar press karke rakhta hai taaki circuit loose na ho.',
      },
      scienceFact: {
        en: 'Hooke’s law keeps steady upward force on the cells even when the torch is shaken.',
        hi: 'हुक के नियम से स्प्रिंग टॉर्च हिलने पर भी लगातार ऊपर बल लगाए रखता है।',
        hinglish: 'Hooke’s law ki wajah se torch hilne par bhi steady upward force bana rehta hai.',
      },
      onRemove: {
        question: {
          en: 'What happens if you remove the base spring?',
          hi: 'अगर तली का स्प्रिंग हटा दिया जाए तो क्या होगा?',
          hinglish: 'Agar base spring hata diya jaaye toh kya hoga?',
        },
        options: {
          en: [
            'The cells lose contact and the light goes out',
            'The light turns blue',
            'The voltage doubles',
          ],
          hi: [
            'सेल ढीले पड़कर संपर्क टूट जाएगा और रोशनी बंद हो जाएगी',
            'रोशनी नीली हो जाएगी',
            'वोल्टेज दोगुना हो जाएगा',
          ],
          hinglish: [
            'Cells loose ho jaayenge aur light band ho jaayegi',
            'Light blue ho jaayegi',
            'Voltage double ho jaayega',
          ],
        },
        correctIndex: 0,
        result: {
          en: 'Without the spring pressing the cells together and connecting the negative end, the circuit opens and the bulb goes dark.',
          hi: 'स्प्रिंग के बिना सेल जुड़े नहीं रहते और परिपथ टूट जाता है, इसलिए बल्ब बुझ जाता है।',
          hinglish: 'Spring ke bina cells press nahi hote aur circuit open ho jaata hai — bulb band ho jaata hai.',
        },
        effect: 'no_power',
      },
    },
    {
      id: 'batteries',
      shape: 'torch_batteries',
      name: { en: 'Dry Cells (3 V)', hi: 'शुष्क सेल (3 V)', hinglish: 'Dry Cells (3 V)' },
      material: 'copper',
      color: '#5ee6b0',
      position: [0, -0.12, 0],
      explodeOffset: [-0.95, 0.15, 0.15],
      job: {
        en: 'Two 1.5 V cells stacked end-to-end supply 3 V to drive current through the bulb.',
        hi: 'एक के ऊपर एक लगे दो 1.5 V सेल मिलकर बल्ब को चलाने के लिए 3 V देते हैं।',
        hinglish: 'Do 1.5 V cells series mein lag kar bulb ko 3 V supply dete hain.',
      },
      scienceFact: {
        en: 'Dry cells convert stored chemical energy into electrical energy; in series their voltages add (1.5 V + 1.5 V = 3 V).',
        hi: 'शुष्क सेल रासायनिक ऊर्जा को विद्युत ऊर्जा में बदलते हैं; श्रेणी में वोल्टता जुड़ती है (1.5 + 1.5 = 3 V)।',
        hinglish: 'Cells chemical energy ko electrical energy mein badalte hain; series mein voltage add hota hai (3 V).',
      },
    },
    {
      id: 'switch',
      shape: 'torch_switch',
      name: { en: 'Slide Switch', hi: 'स्लाइड स्विच', hinglish: 'Slide Switch' },
      material: 'plastic',
      color: '#ffb547',
      position: [0.28, -0.18, 0],
      explodeOffset: [0.95, -0.1, 0.3],
      job: {
        en: 'Joins or separates two metal strips to complete or break the circuit.',
        hi: 'दो धातु पट्टियों को जोड़कर या अलग करके परिपथ को चालू या बंद करता है।',
        hinglish: 'Do metal strips ko jod kar ya alag karke circuit ON/OFF karta hai.',
      },
      scienceFact: {
        en: 'Current only flows around a closed loop. Opening the switch puts insulating air in the path, stopping current everywhere at once.',
        hi: 'धारा केवल बंद परिपथ में बहती है। स्विच खुलते ही हवा कुचालक बन जाती है और धारा तुरंत रुक जाती है।',
        hinglish: 'Current sirf closed loop mein chalta hai. Switch open hote hi air gap current ko turant rok deta hai.',
      },
      onRemove: {
        question: {
          en: 'What happens when we open/remove the switch?',
          hi: 'स्विच हटाने या खोलने पर क्या होगा?',
          hinglish: 'Switch open ya remove karne par kya hoga?',
        },
        options: {
          en: [
            'The circuit breaks and the bulb goes out immediately',
            'The bulb gets brighter',
            'The spring starts spinning',
          ],
          hi: [
            'परिपथ टूट जाता है और बल्ब तुरंत बुझ जाता है',
            'बल्ब और तेज़ जलने लगता है',
            'स्प्रिंग घूमने लगता है',
          ],
          hinglish: [
            'Circuit break ho jaata hai aur bulb turant band ho jaata hai',
            'Bulb aur bright ho jaata hai',
            'Spring ghumne lagta hai',
          ],
        },
        correctIndex: 0,
        result: {
          en: 'Opening the switch breaks the closed path. No current can flow through the filament, so the light goes out right away.',
          hi: 'स्विच खुलते ही बंद रास्ता टूट जाता है। फ़िलामेंट से कोई करंट नहीं बहता और रोशनी तुरंत बुझ जाती है।',
          hinglish: 'Switch open hote hi closed path toot jaata hai — filament mein current nahi jaata aur light band ho jaati hai.',
        },
        effect: 'no_power',
      },
    },
    {
      id: 'bulb',
      shape: 'torch_bulb',
      name: { en: 'Bulb & Filament', hi: 'बल्ब और फ़िलामेंट', hinglish: 'Bulb & Filament' },
      material: 'glass',
      color: '#fff3c4',
      glows: true,
      position: [0, 0.78, 0],
      explodeOffset: [0.3, 0.95, 0.2],
      job: {
        en: 'Turns electrical energy into light by heating a thin coiled tungsten filament.',
        hi: 'पतले टंगस्टन फ़िलामेंट को गर्म करके विद्युत ऊर्जा को प्रकाश में बदलता है।',
        hinglish: 'Patle tungsten filament ko garam karke electricity ko light mein badalta hai.',
      },
      scienceFact: {
        en: 'Heating effect of current (P = I²R): thin wire has high resistance, heating past 2000 °C to glow white.',
        hi: 'धारा का ऊष्मीय प्रभाव (P = I²R): पतले तार का प्रतिरोध अधिक होता है और 2000 °C पर वह सफ़ेद चमकता है।',
        hinglish: 'Heating effect (P = I²R): thin filament ka resistance high hota hai, 2000 °C par white glow karta hai.',
      },
    },
    {
      id: 'reflector',
      shape: 'torch_reflector',
      name: { en: 'Parabolic Reflector', hi: 'परावर्तक दर्पण', hinglish: 'Parabolic Reflector' },
      material: 'steel',
      color: '#f2f5fa',
      position: [0, 0.62, 0],
      explodeOffset: [0, 1.0, 0],
      cuttable: true,
      job: {
        en: 'Catches light emitted backward/sideways and aims it forward as a bright beam.',
        hi: 'पीछे और बग़ल में जाती रोशनी को पकड़कर आगे की ओर तेज़ किरण पुंज बनाता है।',
        hinglish: 'Side aur peeche jaati light ko pakad kar aage seedhi beam banata hai.',
      },
      scienceFact: {
        en: 'Place a light source at the focus of a parabola and every reflected ray travels parallel to the axis.',
        hi: 'परवलय के फोकस पर बल्ब रखने से सभी परावर्तित किरणें अक्ष के समांतर सीधी निकलती हैं।',
        hinglish: 'Parabola ke focus par bulb rakhne se saari reflected rays parallel straight beam banati hain.',
      },
    },
  ],
}
