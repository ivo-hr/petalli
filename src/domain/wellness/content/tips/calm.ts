import type { WellnessTip } from '../../types';

/**
 * Calm tips: breathing, grounding, short meditations, journaling, kindness to
 * yourself, winding down. Supportive, never "it's just hormones", never a
 * replacement for help when distress lasts.
 */
const STOP_EN = 'If it makes you feel more anxious or light-headed, stop and breathe normally.';
const STOP_ES = 'Si te pone más nerviosa o te mareas, para y respira con normalidad.';

export const calmTips: readonly WellnessTip[] = [
  {
    id: 'calm-slow-breathing',
    category: 'calm',
    text: {
      en: {
        title: 'Slow breathing',
        body: 'Slow, deep breathing is one of the relaxation techniques that may help you feel calmer.',
        steps: ['Breathe in gently through your nose for a count of four.', 'Breathe out slowly for a count of six.', 'Keep going for a few minutes.'],
        precautions: STOP_EN,
      },
      es: {
        title: 'Respiración lenta',
        body: 'Respirar despacio y hondo es una de las técnicas de relajación que pueden ayudarte a sentirte más tranquila.',
        steps: ['Coge aire suavemente por la nariz contando hasta cuatro.', 'Suéltalo despacio contando hasta seis.', 'Sigue así unos minutos.'],
        precautions: STOP_ES,
      },
    },
    sourceIds: ['nccih-relaxation', 'mlp-mental-health'],
    evidence: 'limited',
    durationMinutes: 3,
    relevantMoods: ['anxious', 'irritable'],
  },
  {
    id: 'calm-box-breathing',
    category: 'calm',
    text: {
      en: {
        title: 'Box breathing',
        body: 'A steady rhythm to follow can make slow breathing easier: four counts in, hold, out, hold.',
        steps: ['Breathe in for four.', 'Hold for four.', 'Breathe out for four.', 'Hold for four, then start again.'],
        precautions: `Hold gently, never strain. ${STOP_EN}`,
      },
      es: {
        title: 'Respiración en caja',
        body: 'Seguir un ritmo fijo puede facilitar la respiración lenta: cuatro tiempos para coger aire, aguantar, soltar y aguantar.',
        steps: ['Coge aire contando hasta cuatro.', 'Aguanta contando hasta cuatro.', 'Suelta el aire contando hasta cuatro.', 'Aguanta otros cuatro y vuelve a empezar.'],
        precautions: `Aguanta con suavidad, sin forzar. ${STOP_ES}`,
      },
    },
    sourceIds: ['nccih-relaxation'],
    evidence: 'comfort',
    durationMinutes: 4,
    relevantMoods: ['anxious'],
  },
  {
    id: 'calm-grounding-54321',
    category: 'calm',
    text: {
      en: {
        title: '5, 4, 3, 2, 1',
        body: 'Bringing your attention to the present moment, without judging it, is at the heart of mindfulness. Your senses are an easy way in.',
        steps: ['Name 5 things you can see and 4 you can touch.', 'Then 3 you can hear and 2 you can smell.', 'And 1 you can taste.'],
      },
      es: {
        title: '5, 4, 3, 2, 1',
        body: 'Llevar la atención al momento presente, sin juzgarlo, es la base de la atención plena. Los sentidos son una forma fácil de entrar.',
        steps: ['Nombra 5 cosas que ves y 4 que puedes tocar.', 'Luego 3 que oyes y 2 que hueles.', 'Y 1 que puedes saborear.'],
      },
    },
    sourceIds: ['nccih-meditation'],
    evidence: 'comfort',
    durationMinutes: 3,
    relevantMoods: ['anxious', 'irritable'],
  },
  {
    id: 'calm-tense-release',
    category: 'calm',
    text: {
      en: {
        title: 'Tense and let go',
        body: 'Progressive muscle relaxation, tensing and then releasing one muscle group at a time, is a relaxation technique that may help your body unwind.',
        steps: ['Start with your feet: tense for five seconds, then let go.', 'Move up through legs, belly, hands, shoulders and face.', 'Notice the difference after each release.'],
        precautions: `Tense gently, especially anywhere that hurts. ${STOP_EN}`,
      },
      es: {
        title: 'Tensa y suelta',
        body: 'La relajación muscular progresiva, tensar y soltar un grupo de músculos cada vez, es una técnica que puede ayudar a que tu cuerpo se relaje.',
        steps: ['Empieza por los pies: tensa cinco segundos y suelta.', 'Sube por las piernas, la tripa, las manos, los hombros y la cara.', 'Fíjate en la diferencia cada vez que sueltas.'],
        precautions: `Tensa con suavidad, sobre todo donde te duela. ${STOP_ES}`,
      },
    },
    sourceIds: ['nccih-relaxation', 'mlp-mental-health'],
    evidence: 'limited',
    durationMinutes: 10,
    relevantMoods: ['anxious', 'irritable'],
  },
  {
    id: 'calm-breath-focus',
    category: 'calm',
    text: {
      en: {
        title: 'A few minutes with your breath',
        body: 'A short meditation can be as simple as resting your attention on your breath and letting thoughts pass without judging them. It may help with stress.',
        steps: ['Sit comfortably and close your eyes if you like.', 'Notice each breath in and out.', 'When your mind wanders, gently come back to the breath.'],
        precautions: `It's fine to stop at any time. ${STOP_EN}`,
      },
      es: {
        title: 'Unos minutos con tu respiración',
        body: 'Una meditación corta puede ser tan sencilla como dejar la atención en la respiración y dejar pasar los pensamientos sin juzgarlos. Puede ayudar con el estrés.',
        steps: ['Siéntate cómoda y cierra los ojos si quieres.', 'Nota cada vez que entra y sale el aire.', 'Cuando la mente se vaya, vuelve con suavidad a la respiración.'],
        precautions: `Puedes parar cuando quieras. ${STOP_ES}`,
      },
    },
    sourceIds: ['nccih-meditation', 'mlp-mental-health'],
    evidence: 'limited',
    durationMinutes: 5,
    relevantMoods: ['anxious', 'sad', 'irritable'],
  },
  {
    id: 'calm-what-i-did-today',
    category: 'calm',
    text: {
      en: {
        title: 'What you did today',
        body: "On a heavy day, it can help to look at what you did manage rather than what's left.",
        steps: ['Write down three things you did today, however small.', 'Getting up and eating count.', 'Read the list back before bed.'],
      },
      es: {
        title: 'Lo que has hecho hoy',
        body: 'En un día pesado, puede ayudar fijarte en lo que sí has hecho en lugar de en lo que queda.',
        steps: ['Escribe tres cosas que hayas hecho hoy, por pequeñas que sean.', 'Levantarte y comer también cuentan.', 'Vuelve a leer la lista antes de dormir.'],
      },
    },
    sourceIds: ['mlp-stress'],
    evidence: 'comfort',
    durationMinutes: 5,
    relevantMoods: ['sad', 'anxious'],
    careNote: 'lowMood',
  },
  {
    id: 'calm-now-or-later',
    category: 'calm',
    text: {
      en: {
        title: 'Now, or later?',
        body: 'When everything feels urgent, sorting what has to happen now from what can wait takes some weight off.',
        steps: ['Write down everything on your mind.', 'Mark what truly needs doing today.', 'Let the rest wait on the list.'],
      },
      es: {
        title: '¿Ahora o luego?',
        body: 'Cuando todo parece urgente, separar lo que tiene que hacerse ya de lo que puede esperar quita algo de peso.',
        steps: ['Apunta todo lo que tienes en la cabeza.', 'Marca lo que de verdad hay que hacer hoy.', 'Deja que lo demás espere en la lista.'],
      },
    },
    sourceIds: ['mlp-stress'],
    evidence: 'comfort',
    durationMinutes: 5,
    relevantMoods: ['anxious', 'irritable'],
  },
  {
    id: 'calm-reach-out',
    category: 'calm',
    text: {
      en: {
        title: 'Message someone you trust',
        body: 'Support from family or friends helps with stress, and feeling connected is good for your wellbeing.',
        steps: ['Send a short message to someone you like.', "You don't have to explain everything.", 'A call or a walk together counts too.'],
      },
      es: {
        title: 'Escribe a alguien de confianza',
        body: 'El apoyo de la familia o de las amistades ayuda con el estrés, y sentirte acompañada es bueno para tu bienestar.',
        steps: ['Manda un mensaje corto a alguien que te caiga bien.', 'No hace falta que lo expliques todo.', 'Una llamada o un paseo juntas también cuentan.'],
      },
    },
    sourceIds: ['mlp-stress', 'mlp-mental-health'],
    evidence: 'supported',
    durationMinutes: 5,
    relevantMoods: ['sad', 'anxious'],
    careNote: 'lowMood',
  },
  {
    id: 'calm-kind-words',
    category: 'calm',
    text: {
      en: {
        title: 'Talk to yourself like a friend',
        body: 'Noticing your thoughts without judging them is part of mindfulness. On a hard day, try answering them the way you would a friend.',
        steps: ["Notice a harsh thought, like 'I'm useless today'.", 'Ask what you would say to a friend who said it.', 'Say that to yourself, slowly.'],
      },
      es: {
        title: 'Háblate como a una amiga',
        body: 'Fijarte en tus pensamientos sin juzgarlos forma parte de la atención plena. En un día difícil, prueba a responderte como responderías a una amiga.',
        steps: ['Fíjate en un pensamiento duro, como «hoy no sirvo para nada».', 'Piensa qué le dirías a una amiga que lo dijera.', 'Dítelo a ti, despacio.'],
      },
    },
    sourceIds: ['nccih-meditation'],
    evidence: 'comfort',
    durationMinutes: 3,
    relevantMoods: ['sad', 'irritable'],
    careNote: 'lowMood',
  },
  {
    id: 'calm-wind-down',
    category: 'calm',
    text: {
      en: {
        title: 'A wind-down before bed',
        body: 'Relaxing before bed, with a bath, a book or calm music, makes it easier to fall asleep, and good sleep helps with stress.',
        steps: ['Dim the lights half an hour before bed.', 'Put screens away.', 'Do one calm thing you enjoy.'],
      },
      es: {
        title: 'Un rato para desconectar antes de dormir',
        body: 'Relajarte antes de acostarte, con un baño, un libro o música tranquila, ayuda a coger el sueño, y dormir bien ayuda con el estrés.',
        steps: ['Baja las luces media hora antes de acostarte.', 'Aparta las pantallas.', 'Haz una cosa tranquila que te guste.'],
      },
    },
    sourceIds: ['mlp-sleep', 'mlp-stress'],
    evidence: 'supported',
    durationMinutes: 30,
  },
  {
    id: 'calm-walk-it-off',
    category: 'calm',
    text: {
      en: {
        title: 'A walk to clear your head',
        body: 'A daily walk is one of the simple things that help with stress, and many adults feel less anxious right after being active.',
        steps: ['Head out for ten minutes or more.', 'Notice what you see and hear on the way.', 'Leave your messages for later.'],
        precautions: 'Stop if you feel pain, get very short of breath or feel dizzy.',
      },
      es: {
        title: 'Un paseo para despejarte',
        body: 'Pasear cada día es una de las cosas sencillas que ayudan con el estrés, y muchas personas se notan menos ansiosas justo después de moverse.',
        steps: ['Sal diez minutos o más.', 'Fíjate en lo que ves y oyes por el camino.', 'Deja los mensajes para luego.'],
        precautions: 'Para si notas dolor, te falta mucho el aire o te mareas.',
      },
    },
    sourceIds: ['mlp-stress', 'cdc-benefits'],
    evidence: 'supported',
    durationMinutes: 10,
    relevantMoods: ['anxious', 'irritable'],
    avoidWhen: ['lowEnergy'],
  },
  {
    id: 'calm-easy-caffeine',
    category: 'calm',
    text: {
      en: {
        title: 'Easy on the caffeine',
        body: 'Caffeine can make anxious feelings worse for some people, and too much of it adds to stress.',
        steps: ['Notice how you feel after coffee or energy drinks.', 'Try decaf or an infusion for your next cup.'],
      },
      es: {
        title: 'Con calma con la cafeína',
        body: 'A algunas personas la cafeína les aumenta la ansiedad, y tomar demasiada suma estrés.',
        steps: ['Fíjate en cómo te sientes después del café o las bebidas energéticas.', 'Prueba un descafeinado o una infusión en la próxima taza.'],
      },
    },
    sourceIds: ['mlp-anxiety', 'mlp-stress'],
    evidence: 'supported',
    relevantMoods: ['anxious'],
  },
];
