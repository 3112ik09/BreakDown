import type { ObjectDef } from '../types/object'

/**
 * Click-type Ballpoint Pen — Stage 1 primary object.
 * Units: 1 unit ≈ 3.5 cm. Pen stands vertically along the Y axis, tip pointing down (-Y).
 * All science facts hand-written in English, Hindi, and Hinglish.
 */
export const BALLPOINT_PEN: ObjectDef = {
  id: 'ballpoint_pen',
  name: {
    en: 'Click Ballpoint Pen',
    hi: 'क्लिक बॉलपॉइंट पेन',
    hinglish: 'Click Ballpoint Pen',
  },
  blurb: {
    en: 'A tiny spring and cam lock turn one thumb press into a click.',
    hi: 'एक छोटा स्प्रिंग और कैम लॉक अंगूठे के दबाव को क्लिक में बदलते हैं।',
    hinglish: 'Ek chhota spring aur cam lock thumb press ko click mein badalte hain.',
  },
  icon: '🖊️',
  source: 'verified',
  isElectrical: false,
  available: true,
  concepts: {
    en: ['Hooke’s Law (Spring)', 'Cam & Ratchet', 'Rolling Friction', 'Capillary Action'],
    hi: ['हुक का नियम (स्प्रिंग)', 'कैम और रैचेट', 'रोलिंग घर्षण', 'केशिका क्रिया'],
    hinglish: ['Hooke’s Law (Spring)', 'Cam & Ratchet', 'Rolling Friction', 'Capillary Action'],
  },
  layout: {
    offset: [0, 0.08, 0],
    assembled: { dist: 5.4, y: 0.05, theta: 0.35, phi: 1.38 },
    exploded: { dist: 6.8, y: 0.05, theta: 0.48, phi: 1.32 },
    cutaway: { dist: 4.5, y: 0.02, theta: 0.08, phi: 1.48 },
    working: { dist: 5.0, y: -0.08, theta: 0.18, phi: 1.44 },
  },
  cycle: [
    {
      partId: 'clicker',
      phase: 0.25,
      viz: {
        kind: 'force',
        arrows: [{ at: [0, 2.05, 0], dir: [0, -1, 0], color: '#38bdf8', scale: 0.9 }],
      },
      text: {
        en: 'You press the clicker button down. It pushes the cam and the ink refill downward together.',
        hi: 'तुम क्लिकर बटन नीचे दबाते हो। यह कैम और स्याही की रिफिल को एक साथ नीचे धकेलता है।',
        hinglish: 'Tum clicker button neeche dabate ho. Ye cam aur ink refill ko saath mein neeche push karta hai.',
      },
    },
    {
      partId: 'cam',
      phase: 0.55,
      viz: {
        kind: 'spin',
        at: [0, 1.18, 0],
        axis: 'y',
        radius: 0.42,
        color: '#f59e0b',
      },
      text: {
        en: 'Angled teeth on the cam rotate it slightly and lock it onto a deep step inside the barrel, holding the tip out.',
        hi: 'कैम के तिरछे दाँते उसे थोड़ा घुमाते हैं और बैरल के अंदर एक खाँचे में अटका देते हैं, जिससे नोक बाहर रुक जाती है।',
        hinglish: 'Cam ke angled teeth usse thoda ghumate hain aur barrel ke groove mein lock kar dete hain — tip bahar ruk jaati hai.',
      },
    },
    {
      partId: 'spring',
      phase: 0.72,
      viz: {
        kind: 'force',
        arrows: [{ at: [0.35, -1.25, 0], dir: [0, 1, 0], color: '#34d399', scale: 0.8 }],
      },
      text: {
        en: 'Near the tip, the steel spring is compressed and stores elastic potential energy, constantly pushing upward.',
        hi: 'नोक के पास स्टील का स्प्रिंग दब जाता है और प्रत्यास्थ स्थितिज ऊर्जा जमा कर लेता है, जो लगातार ऊपर धकेलता है।',
        hinglish: 'Tip ke paas steel spring compress ho jaata hai aur elastic potential energy store karta hai, upar push karte hue.',
      },
    },
    {
      partId: 'spring',
      phase: 1.0,
      viz: {
        kind: 'force',
        arrows: [{ at: [0, -1.45, 0], dir: [0, 1, 0], color: '#34d399', scale: 0.95 }],
      },
      text: {
        en: 'Press the clicker again: the cam rotates off the lock, and the spring snaps the refill back inside!',
        hi: 'दोबारा क्लिकर दबाओ: कैम लॉक से फिसलता है, और स्प्रिंग रिफिल को झटके से वापस अंदर खींच लेता है!',
        hinglish: 'Dobara clicker dabao: cam lock se slip hota hai, aur spring refill ko turant wapas andar kheench leta hai!',
      },
    },
  ],
  parts: [
    {
      id: 'barrel',
      shape: 'pen_barrel',
      name: {
        en: 'Outer Barrel',
        hi: 'बाहरी बैरल (खोल)',
        hinglish: 'Outer Barrel',
      },
      material: 'plastic',
      color: '#1e3a5f',
      position: [0, 0.2, 0],
      explodeOffset: [-1.15, 0.25, 0],
      cuttable: true,
      job: {
        en: 'Holds every internal part aligned and has hidden vertical grooves that guide the click cam.',
        hi: 'अंदर के सभी हिस्सों को सीध में रखता है और इसकी अंदरूनी नालियाँ क्लिक कैम को रास्ता दिखाती हैं।',
        hinglish: 'Andar ke saare parts ko align rakhta hai aur iske hidden grooves click cam ko guide karte hain.',
      },
      scienceFact: {
        en: 'A hollow cylinder resists bending almost as well as a solid rod while using far less plastic.',
        hi: 'एक खोखला बेलन कम प्लास्टिक में भी ठोस छड़ जैसी मज़बूती से झुकने का विरोध करता है।',
        hinglish: 'Hollow cylinder kam plastic mein bhi solid rod jitni strength deta hai bending ke against.',
      },
    },
    {
      id: 'grip',
      shape: 'pen_grip',
      name: {
        en: 'Rubber Grip',
        hi: 'रबर ग्रिप',
        hinglish: 'Rubber Grip',
      },
      material: 'rubber',
      color: '#334155',
      position: [0, -0.78, 0],
      explodeOffset: [-0.95, -0.45, 0.25],
      cuttable: true,
      job: {
        en: 'Cushions your fingers and keeps the pen from slipping while you write.',
        hi: 'उँगलियों को आराम देता है और लिखते समय पेन को फिसलने से रोकता है।',
        hinglish: 'Fingers ko cushion deta hai aur likhte time pen ko slip hone se rokta hai.',
      },
      scienceFact: {
        en: 'Soft rubber has a high coefficient of friction against skin, so you need less squeeze force to hold it.',
        hi: 'मुलायम रबर का त्वचा के साथ घर्षण गुणांक अधिक होता है, इसलिए पेन पकड़ने में कम ज़ोर लगता है।',
        hinglish: 'Soft rubber ka friction coefficient high hota hai, isliye kam force se pen grip ho jaata hai.',
      },
    },
    {
      id: 'tip_cone',
      shape: 'pen_tip_cone',
      name: {
        en: 'Tip Cone',
        hi: 'नोक का शंकु (टिप कोन)',
        hinglish: 'Tip Cone',
      },
      material: 'steel',
      color: '#cbd5e1',
      position: [0, -1.48, 0],
      explodeOffset: [0, -0.95, 0],
      cuttable: true,
      job: {
        en: 'Screws onto the front of the barrel and acts as the hard stop that the spring pushes against.',
        hi: 'बैरल के आगे कसता है और वह मज़बूत दीवार बनता है जिस पर स्प्रिंग टिककर धक्का लगाता है।',
        hinglish: 'Barrel ke aage screw hota hai aur wo stop banta hai jiske against spring push karta hai.',
      },
      scienceFact: {
        en: 'Screw threads are actually a wrapped inclined plane—turning a small twist into a tight axial hold.',
        hi: 'पेंच की चूड़ियाँ असल में लिपटा हुआ आनत तल (inclined plane) हैं, जो हल्के घुमाव को मज़बूत पकड़ बनाती हैं।',
        hinglish: 'Screw threads ek wrapped inclined plane hote hain, jo chhote twist ko tight grip mein badalte hain.',
      },
    },
    {
      id: 'clicker',
      shape: 'pen_clicker',
      name: {
        en: 'Clicker Plunger',
        hi: 'क्लिकर बटन (प्लेंजर)',
        hinglish: 'Clicker Button',
      },
      material: 'plastic',
      color: '#38bdf8',
      position: [0, 1.72, 0],
      explodeOffset: [0, 0.95, 0],
      cuttable: false,
      job: {
        en: 'Transfers your thumb push down to the rotating cam inside the barrel.',
        hi: 'तुम्हारे अंगूठे के दबाव को बैरल के अंदर घूमने वाले कैम तक पहुँचाता है।',
        hinglish: 'Tumhare thumb ke push ko barrel ke andar cam tak transfer karta hai.',
      },
      scienceFact: {
        en: 'Its sawtooth bottom edge turns straight vertical motion into a tiny rotational twist.',
        hi: 'इसके निचले दाँते सीधी ऊपर-नीचे की गति को हल्के घुमाव (रोटेशन) में बदल देते हैं।',
        hinglish: 'Iske neeche ke sawtooth teeth seedhe vertical push ko rotation mein convert karte hain.',
      },
    },
    {
      id: 'cam',
      shape: 'pen_cam',
      name: {
        en: 'Ratchet Cam',
        hi: 'रैचेट कैम (लॉक)',
        hinglish: 'Ratchet Cam',
      },
      material: 'plastic',
      color: '#f59e0b',
      position: [0, 1.24, 0],
      explodeOffset: [0.85, 0.72, 0.15],
      cuttable: false,
      job: {
        en: 'Rotates one tooth per click to alternate between locked-out (writing) and retracted (safe).',
        hi: 'हर क्लिक पर एक दाँत घूमकर नोक को कभी बाहर लॉक करता है और कभी अंदर भेजता है।',
        hinglish: 'Har click par ek tooth ghum kar tip ko alternately lock-out aur retract karta hai.',
      },
      scienceFact: {
        en: 'This is a mechanical 1-bit memory (flip-flop): it remembers whether the pen is ON or OFF with zero electricity.',
        hi: 'यह बिना बिजली की यांत्रिक 1-बिट मेमोरी है: यह याद रखती है कि पेन खुला है या बंद।',
        hinglish: 'Ye bina bijli ki mechanical 1-bit memory hai — yaad rakhti hai ki pen ON hai ya OFF.',
      },
      onRemove: {
        question: {
          en: 'What happens if we remove the ratchet cam?',
          hi: 'अगर हम रैचेट कैम हटा दें तो क्या होगा?',
          hinglish: 'Agar ratchet cam hata dein toh kya hoga?',
        },
        options: {
          en: [
            'The tip pops right back in—it cannot stay locked out',
            'The ink dries immediately',
            'The pen writes upside down',
          ],
          hi: [
            'नोक तुरंत वापस अंदर चली जाएगी—बाहर लॉक नहीं रुकेगी',
            'स्याही तुरंत सूख जाएगी',
            'पेन उल्टा लिखने लगेगा',
          ],
          hinglish: [
            'Tip wapas andar chali jaayegi—bahar lock nahi rukegi',
            'Ink turant sookh jaayegi',
            'Pen ulta likhne lagega',
          ],
        },
        correctIndex: 0,
        result: {
          en: 'Without the cam to catch on the barrel groove, the spring immediately pushes the refill back up as soon as you lift your thumb.',
          hi: 'बैरल के खाँचे में अटकने के लिए कैम न होने से, अंगूठा हटाते ही स्प्रिंग रिफिल को तुरंत वापस ऊपर धकेल देता है।',
          hinglish: 'Cam na hone se refill lock nahi ho paati—thumb hatate hi spring usse turant wapas upar bhej deta hai.',
        },
        effect: 'no_click',
      },
    },
    {
      id: 'refill',
      shape: 'pen_refill',
      name: {
        en: 'Ink Refill & Ball Tip',
        hi: 'स्याही रिफिल और बॉल टिप',
        hinglish: 'Ink Refill & Ball Tip',
      },
      material: 'brass',
      color: '#2563eb',
      position: [0, -0.22, 0],
      explodeOffset: [0.95, -0.05, 0],
      cuttable: false,
      job: {
        en: 'Stores thick oil-based ink and rolls a tiny brass/tungsten ball across paper to lay down a clean line.',
        hi: 'गाढ़ी स्याही सँभालता है और कागज़ पर नन्ही गेंद घुमाकर साफ़ लकीर बनाता है।',
        hinglish: 'Thick ink store karta hai aur paper par tiny ball roll karke clean line banata hai.',
      },
      scienceFact: {
        en: 'Gravity pulls ink down, while friction with the paper rolls the tiny 0.7 mm ball—coating one side with ink and rolling it onto the page.',
        hi: 'गुरुत्वाकर्षण स्याही नीचे लाता है और कागज़ का घर्षण 0.7 mm की गेंद घुमाता है, जिससे स्याही कागज़ पर छपती है।',
        hinglish: 'Gravity ink neeche laati hai aur paper ka friction 0.7 mm ball ko roll karke ink transfer karta hai.',
      },
    },
    {
      id: 'spring',
      shape: 'pen_spring',
      name: {
        en: 'Return Spring',
        hi: 'रिटर्न स्प्रिंग',
        hinglish: 'Return Spring',
      },
      material: 'steel',
      color: '#e2e8f0',
      position: [0, -1.2, 0],
      explodeOffset: [0.95, -0.82, 0.2],
      cuttable: false,
      job: {
        en: 'Pushes the refill back up into the barrel when you unlock the clicker.',
        hi: 'क्लिकर अनलॉक होते ही रिफिल को वापस बैरल के अंदर धकेलता है।',
        hinglish: 'Clicker unlock hote hi refill ko wapas barrel ke andar push karta hai.',
      },
      scienceFact: {
        en: 'Hooke’s Law (F = −kx): the farther you compress the steel coil, the stronger it pushes back to its original length.',
        hi: 'हुक का नियम (F = −kx): स्टील का स्प्रिंग जितना ज़्यादा दबेगा, उतनी ही ज़्यादा ताक़त से वापस फैलेगा।',
        hinglish: 'Hooke’s Law (F = −kx): jitna zyada spring compress hoga, utni zyada force se wapas push karega.',
      },
      onRemove: {
        question: {
          en: 'What will happen if we remove the return spring?',
          hi: 'अगर हम रिटर्न स्प्रिंग हटा दें तो क्या होगा?',
          hinglish: 'Agar return spring hata dein toh kya hoga?',
        },
        options: {
          en: [
            'The tip stays stuck out and will not retract on its own',
            'The barrel breaks in half',
            'The ink changes color',
          ],
          hi: [
            'नोक बाहर ही अटकी रहेगी और अपने आप वापस अंदर नहीं जाएगी',
            'बैरल बीच से टूट जाएगा',
            'स्याही का रंग बदल जाएगा',
          ],
          hinglish: [
            'Tip bahar hi atki rahegi aur apne aap retract nahi hogi',
            'Barrel beech se toot jaayega',
            'Ink ka color badal jaayega',
          ],
        },
        correctIndex: 0,
        result: {
          en: 'With no spring storing elastic energy, nothing pushes the refill upward. Clicking unlocks the cam, but the tip just stays dangling out!',
          hi: 'स्प्रिंग न होने से कोई ऊर्जा जमा नहीं होती और रिफिल को ऊपर धकेलने वाला कुछ नहीं बचता। नोक बाहर ही लटकी रह जाती है!',
          hinglish: 'Spring na hone se refill ko upar push karne wala koi force nahi bachta. Tip bahar hi atki reh jaati hai!',
        },
        effect: 'no_retract',
      },
    },
    {
      id: 'clip',
      shape: 'pen_clip',
      name: {
        en: 'Pocket Clip',
        hi: 'पॉकेट क्लिप',
        hinglish: 'Pocket Clip',
      },
      material: 'steel',
      color: '#94a3b8',
      position: [0.27, 0.92, 0],
      explodeOffset: [1.05, 0.55, -0.2],
      cuttable: false,
      job: {
        en: 'Clips the pen onto a shirt pocket or notebook and stops it from rolling off a desk.',
        hi: 'पेन को जेब या कॉपी में अटकाता है और मेज़ से लुढ़कने से रोकता है।',
        hinglish: 'Pen ko pocket ya notebook mein clip karta hai aur desk se roll hone se rokta hai.',
      },
      scienceFact: {
        en: 'The clip acts as a tiny cantilever beam—it bends elastically over fabric and springs back to grip it.',
        hi: 'क्लिप एक छोटे कैंटिलीवर बीम की तरह काम करता है—कपड़े पर थोड़ा मुड़कर वापस जकड़ लेता है।',
        hinglish: 'Clip ek chhote cantilever beam ki tarah bend hokar cloth ko tightly grip karta hai.',
      },
    },
  ],
}
