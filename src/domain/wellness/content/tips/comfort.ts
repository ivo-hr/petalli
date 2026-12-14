import type { WellnessTip } from '../../types';

/** Comfort tips: self-care for cramps, aches, tummy, headaches, sleep, skin and periods. No medicines. */
export const comfortTips: readonly WellnessTip[] = [
  {
    id: 'comfort-heat',
    category: 'comfort',
    text: {
      en: {
        title: 'Heat on your lower belly',
        body: 'A heating pad or hot-water bottle on the lower belly is one of the simplest ways to ease period cramps.',
        steps: ['Wrap the hot-water bottle in a cover or a towel.', 'Rest with it on your lower belly.', 'Take it off if it feels too hot.'],
        precautions: "Don't put it straight on bare skin or fall asleep with it, to avoid burns.",
      },
      es: {
        title: 'Calor en la parte baja de la tripa',
        body: 'Una manta eléctrica o una bolsa de agua caliente en la parte baja de la tripa es de lo más sencillo para aliviar los dolores de regla.',
        steps: ['Envuelve la bolsa en una funda o una toalla.', 'Descansa con ella sobre la parte baja de la tripa.', 'Quítatela si notas demasiado calor.'],
        precautions: 'No la pongas directamente sobre la piel ni te duermas con ella, para evitar quemaduras.',
      },
    },
    sourceIds: ['mlp-period-pain'],
    evidence: 'supported',
    durationMinutes: 20,
    relevantSymptoms: ['cramps', 'pain'],
    relevantPhases: ['menstruation'],
    careNote: 'periodPain',
  },
  {
    id: 'comfort-warm-bath',
    category: 'comfort',
    text: {
      en: {
        title: 'A warm bath',
        body: 'A hot bath is another self-care idea for period cramps, and a nice way to make yourself rest.',
        steps: ['Run it warm and comfortable.', 'Add music or a podcast you like.', 'Wrap up warm afterwards.'],
        precautions: 'Keep the water warm, not scalding, and stand up slowly if you feel light-headed.',
      },
      es: {
        title: 'Un baño calentito',
        body: 'Un baño caliente es otra idea de autocuidado para los dolores de regla, y una forma agradable de obligarte a descansar.',
        steps: ['Que esté caliente pero agradable.', 'Ponte música o un pódcast que te guste.', 'Abrígate bien al salir.'],
        precautions: 'Que el agua esté caliente, no ardiendo, y levántate despacio si te notas mareada.',
      },
    },
    sourceIds: ['mlp-period-pain'],
    evidence: 'supported',
    durationMinutes: 20,
    relevantSymptoms: ['cramps'],
    relevantPhases: ['menstruation'],
    careNote: 'periodPain',
  },
  {
    id: 'comfort-rest-position',
    category: 'comfort',
    text: {
      en: {
        title: 'Rest in a comfy position',
        body: 'Resting well is part of looking after yourself with period pain. Find whatever position feels easiest for you.',
        steps: ['Try lying on your side with your knees bent and a pillow between them.', 'Or lie on your back with a cushion under your knees.', 'Add a blanket and something warm to drink.'],
      },
      es: {
        title: 'Descansa en una postura cómoda',
        body: 'Descansar bien forma parte de cuidarte cuando tienes dolor de regla. Busca la postura que te resulte más llevadera.',
        steps: ['Prueba a tumbarte de lado con las rodillas dobladas y un cojín entre ellas.', 'O boca arriba con un cojín bajo las rodillas.', 'Añade una mantita y algo calentito para beber.'],
      },
    },
    sourceIds: ['mlp-period-pain'],
    evidence: 'comfort',
    durationMinutes: 15,
    relevantSymptoms: ['cramps', 'pain'],
    relevantEnergy: ['low'],
    careNote: 'periodPain',
  },
  {
    id: 'comfort-back-pack',
    category: 'comfort',
    text: {
      en: {
        title: 'Warm or cold for an achy back',
        body: 'Hot or cold packs are among the options for an aching back. Use whichever feels better to you.',
        steps: ['Wrap the pack in a thin towel.', 'Rest it on the sore spot for a while.', 'Get up and move gently in between.'],
        precautions: "See a health professional if the pain is severe, follows an injury or isn't better after three days.",
      },
      es: {
        title: 'Calor o frío para la espalda',
        body: 'El calor o el frío están entre las opciones para la espalda dolorida. Usa lo que te siente mejor.',
        steps: ['Envuelve la bolsa en una toalla fina.', 'Apóyala un rato en la zona que duele.', 'Entre medias, levántate y muévete con suavidad.'],
        precautions: 'Consulta en tu centro de salud si el dolor es intenso, viene de un golpe o no mejora en tres días.',
      },
    },
    sourceIds: ['mlp-back-pain'],
    evidence: 'supported',
    durationMinutes: 15,
    relevantSymptoms: ['pain'],
  },
  {
    id: 'comfort-keep-things-moving',
    category: 'comfort',
    text: {
      en: {
        title: 'Keep things moving',
        body: 'Fibre-rich fruit, vegetables and grains, plenty of liquids and some exercise all help keep your bowels regular.',
        steps: ["Have a glass of water with each meal.", 'Add a piece of fruit or some vegetables.', "Go when you feel the need: don't hold it in."],
      },
      es: {
        title: 'Que el intestino se mueva',
        body: 'La fruta, la verdura y los cereales con fibra, beber suficiente líquido y moverse ayudan a que el intestino vaya con regularidad.',
        steps: ['Toma un vaso de agua en cada comida.', 'Añade una pieza de fruta o algo de verdura.', 'Ve al baño cuando tengas ganas, sin aguantarte.'],
      },
    },
    sourceIds: ['mlp-constipation'],
    evidence: 'established',
    relevantSymptoms: ['bloating'],
  },
  {
    id: 'comfort-headache-pause',
    category: 'comfort',
    text: {
      en: {
        title: 'A pause for your head',
        body: 'Tension headaches are linked to stress, tight muscles, poor sleep and missed meals. A calm break may help.',
        steps: ['Rest somewhere quiet for a few minutes.', "Eat something if you've skipped a meal.", 'Relax your neck and shoulders.'],
      },
      es: {
        title: 'Una pausa para la cabeza',
        body: 'Los dolores de cabeza por tensión se relacionan con el estrés, los músculos tensos, dormir mal y saltarse comidas. Una pausa tranquila puede ayudar.',
        steps: ['Descansa unos minutos en un sitio tranquilo.', 'Come algo si te has saltado una comida.', 'Relaja el cuello y los hombros.'],
      },
    },
    sourceIds: ['mlp-headache'],
    evidence: 'supported',
    durationMinutes: 10,
    relevantSymptoms: ['headache'],
    careNote: 'headache',
  },
  {
    id: 'comfort-sleep-schedule',
    category: 'comfort',
    text: {
      en: {
        title: 'Same bedtime, same wake-up',
        body: 'Going to bed and getting up at about the same time each day is one of the basics of good sleep. Most adults need 7 to 9 hours.',
        steps: ['Pick a wake-up time you can keep, weekends too.', 'Count back to a bedtime.', 'Get some daylight in the morning.'],
      },
      es: {
        title: 'Misma hora para acostarte y levantarte',
        body: 'Acostarte y levantarte más o menos a la misma hora cada día es una de las bases de dormir bien. La mayoría de las personas adultas necesita de 7 a 9 horas.',
        steps: ['Elige una hora de levantarte que puedas mantener, también el fin de semana.', 'Cuenta hacia atrás para tu hora de dormir.', 'Busca un poco de luz natural por la mañana.'],
      },
    },
    sourceIds: ['mlp-sleep'],
    evidence: 'established',
    relevantEnergy: ['low'],
  },
  {
    id: 'comfort-sleep-room',
    category: 'comfort',
    text: {
      en: {
        title: 'Cool, dark and quiet',
        body: 'A bedroom that is cool, dark and quiet, without screens, makes sleep easier.',
        steps: ['Leave your phone charging outside the bedroom.', 'Block out light with curtains or a sleep mask.', 'Open the window a bit before bed.'],
      },
      es: {
        title: 'Fresquito, a oscuras y en silencio',
        body: 'Un dormitorio fresco, oscuro y tranquilo, sin pantallas, ayuda a dormir.',
        steps: ['Deja el móvil cargando fuera del dormitorio.', 'Tapa la luz con cortinas o un antifaz.', 'Ventila un poco antes de acostarte.'],
      },
    },
    sourceIds: ['mlp-sleep'],
    evidence: 'established',
  },
  {
    id: 'comfort-sleep-get-up',
    category: 'comfort',
    text: {
      en: {
        title: "Can't sleep? Get up for a bit",
        body: "If you can't fall asleep after about 20 minutes, get up and do something relaxing until you feel sleepy.",
        steps: ['Keep the lights low.', 'Read something calm or listen to soft music.', 'Go back to bed when you feel sleepy.'],
      },
      es: {
        title: '¿No te duermes? Levántate un rato',
        body: 'Si a los 20 minutos más o menos no te has dormido, levántate y haz algo relajante hasta que te entre sueño.',
        steps: ['Mantén la luz tenue.', 'Lee algo tranquilo o escucha música suave.', 'Vuelve a la cama cuando te entre sueño.'],
      },
    },
    sourceIds: ['mlp-sleep'],
    evidence: 'established',
  },
  {
    id: 'comfort-evening-caffeine',
    category: 'comfort',
    text: {
      en: {
        title: 'Caffeine earlier in the day',
        body: 'Caffeine in the afternoon or evening, alcohol before bed and big late meals can all get in the way of sleep.',
        steps: ['Make your last coffee or tea a morning one.', 'Have dinner a little earlier.', 'Choose a caffeine-free infusion at night.'],
      },
      es: {
        title: 'La cafeína, mejor temprano',
        body: 'La cafeína por la tarde o por la noche, el alcohol antes de dormir y las cenas copiosas y tardías pueden dificultar el sueño.',
        steps: ['Que tu último café o té sea por la mañana.', 'Cena un poco antes.', 'Por la noche, una infusión sin cafeína.'],
      },
    },
    sourceIds: ['mlp-sleep'],
    evidence: 'established',
  },
  {
    id: 'comfort-gentle-skin',
    category: 'comfort',
    text: {
      en: {
        title: 'Gentle with breakouts',
        body: 'With spots, clean your skin gently, try not to touch or squeeze them, and keep out of strong sun. Stress can make acne worse.',
        steps: ['Wash with a mild cleanser and lukewarm water.', 'Pat dry instead of rubbing.', 'Keep your hands away from your face.'],
      },
      es: {
        title: 'Con cariño con los granitos',
        body: 'Con granitos, limpia la piel con suavidad, intenta no tocarlos ni apretarlos y evita el sol fuerte. El estrés puede empeorar el acné.',
        steps: ['Lávate con un limpiador suave y agua templada.', 'Sécate a toquecitos, sin frotar.', 'Aparta las manos de la cara.'],
      },
    },
    sourceIds: ['mlp-acne'],
    evidence: 'supported',
    relevantSymptoms: ['acne'],
  },
  {
    id: 'comfort-change-products',
    category: 'comfort',
    text: {
      en: {
        title: 'Fresh products, often',
        body: 'Changing or cleaning pads, tampons, cups or period underwear often helps you stay comfortable and clean.',
        steps: ['Carry a spare in your bag.', 'Set a reminder if you tend to forget.', 'Follow each product’s instructions for how long to wear it.'],
      },
      es: {
        title: 'Cambia de producto a menudo',
        body: 'Cambiar o lavar a menudo las compresas, los tampones, la copa o las bragas menstruales ayuda a sentirte cómoda y limpia.',
        steps: ['Lleva uno de repuesto en el bolso.', 'Ponte un recordatorio si se te suele olvidar.', 'Sigue las instrucciones de cada producto sobre cuánto tiempo llevarlo.'],
      },
    },
    sourceIds: ['mlp-menstruation'],
    evidence: 'established',
    relevantPhases: ['menstruation'],
    careNote: 'heavyBleeding',
  },
  {
    id: 'comfort-know-your-pattern',
    category: 'comfort',
    text: {
      en: {
        title: 'Get to know your pattern',
        body: "Tracking your period each month helps you learn what's usual for you and spot changes. Cycles that are a bit shorter or longer can still be normal.",
        steps: ['Log your bleeding days here.', 'Add how you feel on harder days.', 'Bring your notes if you see a health professional.'],
      },
      es: {
        title: 'Conoce tu ritmo',
        body: 'Apuntar tu regla cada mes te ayuda a conocer lo habitual para ti y a notar cambios. Los ciclos algo más cortos o más largos también pueden ser normales.',
        steps: ['Anota aquí tus días de sangrado.', 'Añade cómo te sientes los días más difíciles.', 'Lleva tus notas si vas a consulta.'],
      },
    },
    sourceIds: ['mlp-menstruation'],
    evidence: 'established',
    careNote: 'newSymptoms',
  },
];
