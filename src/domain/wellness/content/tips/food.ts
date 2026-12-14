import type { WellnessTip } from '../../types';

/**
 * Food tips. Always more than one food, always a vegetarian and a vegan
 * option; the allergen line and the options come from the foods table.
 * No amounts are quoted, and no food is said to treat anything.
 * Pending (needs the NIH ODS fact sheets checked by hand): iron + vitamin C
 * pairing, and magnesium-containing foods.
 */
export const foodTips: readonly WellnessTip[] = [
  {
    id: 'food-iron-legumes',
    category: 'food',
    text: {
      en: {
        title: 'Iron from legumes',
        body: 'Lentils, white beans and peas are plant foods that contain iron. A warm bowl of legumes is an easy way to include some.',
        steps: ['Try a lentil stew or a pea soup.', 'Add white beans to a salad.', 'Tinned legumes are a quick option too.'],
      },
      es: {
        title: 'Hierro de las legumbres',
        body: 'Las lentejas, las alubias blancas y los guisantes son alimentos vegetales con hierro. Un plato caliente de legumbres es una forma fácil de incluirlo.',
        steps: ['Prueba unas lentejas guisadas o una crema de guisantes.', 'Añade alubias blancas a una ensalada.', 'Las legumbres de bote también valen y son rápidas.'],
      },
    },
    sourceIds: ['mlp-iron'],
    evidence: 'established',
    relevantPhases: ['menstruation'],
    careNote: 'heavyBleeding',
    foodIds: ['lentils', 'white-beans', 'peas'],
  },
  {
    id: 'food-iron-greens-nuts',
    category: 'food',
    text: {
      en: {
        title: 'Spinach and nuts',
        body: 'Spinach and nuts contain iron too. A spinach side or a small handful of nuts adds a little to your day.',
        steps: ['Stir a handful of spinach into pasta, rice or a stew.', 'Keep a small handful of nuts for a snack.'],
      },
      es: {
        title: 'Espinacas y frutos secos',
        body: 'Las espinacas y los frutos secos también tienen hierro. Una guarnición de espinacas o un puñadito de frutos secos suman un poco a tu día.',
        steps: ['Añade un puñado de espinacas a la pasta, al arroz o a un guiso.', 'Guarda un puñadito de frutos secos para picar.'],
      },
    },
    sourceIds: ['mlp-iron'],
    evidence: 'established',
    relevantPhases: ['menstruation'],
    careNote: 'heavyBleeding',
    foodIds: ['spinach', 'tree-nuts'],
  },
  {
    id: 'food-iron-main-meal',
    category: 'food',
    text: {
      en: {
        title: 'Iron at the main meal',
        body: 'Lean meat and chicken contain iron, and so do beans and lentils. Pick whichever fits the way you eat.',
        steps: ['Chicken with peas or beans is a classic.', 'A lentil or bean dish works just as well without meat.'],
      },
      es: {
        title: 'Hierro en la comida principal',
        body: 'La carne magra y el pollo tienen hierro, y las alubias y las lentejas también. Elige lo que encaje con tu forma de comer.',
        steps: ['Pollo con guisantes o alubias es un clásico.', 'Un plato de lentejas o alubias funciona igual de bien sin carne.'],
      },
    },
    sourceIds: ['mlp-iron'],
    evidence: 'established',
    relevantPhases: ['menstruation'],
    careNote: 'heavyBleeding',
    foodIds: ['lean-meat', 'poultry', 'kidney-beans', 'lentils'],
  },
  {
    id: 'food-fibre-whole-grains',
    category: 'food',
    text: {
      en: {
        title: 'Whole grains for fibre',
        body: "Oats, wholemeal bread and brown rice are whole grains with fibre. If you're not used to much fibre, add it bit by bit: a sudden jump can bring gas and bloating.",
        steps: ['Start the day with oats.', 'Swap white bread for wholemeal at one meal.', 'Increase it little by little.'],
      },
      es: {
        title: 'Cereales integrales para la fibra',
        body: 'La avena, el pan integral y el arroz integral son cereales integrales con fibra. Si no tomas mucha, ve sumándola poco a poco: un cambio brusco puede dar gases e hinchazón.',
        steps: ['Empieza el día con avena.', 'Cambia el pan blanco por integral en una comida.', 'Ve aumentando poco a poco.'],
      },
    },
    sourceIds: ['mlp-fiber'],
    evidence: 'established',
    avoidWhen: ['bloating'],
    foodIds: ['oats', 'wholemeal-bread', 'brown-rice'],
  },
  {
    id: 'food-fibre-fruit-veg',
    category: 'food',
    text: {
      en: {
        title: 'Fruit and veg for fibre',
        body: 'Fruit and vegetables bring fibre too. Some at each meal adds up without much effort.',
        steps: ['Have a piece of fruit with breakfast.', 'Keep carrots to nibble on.', 'Add a handful of berries to yogurt or oats.'],
      },
      es: {
        title: 'Fruta y verdura con fibra',
        body: 'La fruta y la verdura también aportan fibra. Un poco en cada comida suma sin mucho esfuerzo.',
        steps: ['Toma una pieza de fruta en el desayuno.', 'Ten zanahorias a mano para picar.', 'Añade un puñado de frutos rojos al yogur o a la avena.'],
      },
    },
    sourceIds: ['mlp-fiber'],
    evidence: 'established',
    foodIds: ['apple', 'pear', 'berries', 'carrots'],
  },
  {
    id: 'food-seed-nut-snack',
    category: 'food',
    text: {
      en: {
        title: 'A seed and nut snack',
        body: 'Nuts and seeds are among the foods with fibre. A small handful makes an easy snack between meals.',
        steps: ['Mix pumpkin seeds and a few nuts in a small pot.', 'Sprinkle seeds over a salad or soup.'],
      },
      es: {
        title: 'Un tentempié de semillas y frutos secos',
        body: 'Los frutos secos y las semillas están entre los alimentos con fibra. Un puñadito es un tentempié fácil entre horas.',
        steps: ['Mezcla pipas de calabaza y unos frutos secos en un tarrito.', 'Espolvorea semillas sobre una ensalada o una crema.'],
      },
    },
    sourceIds: ['mlp-fiber'],
    evidence: 'established',
    foodIds: ['pumpkin-seeds', 'tree-nuts'],
  },
  {
    id: 'food-protein-plant',
    category: 'food',
    text: {
      en: {
        title: 'Plant protein',
        body: 'Beans, chickpeas and lentils are protein foods, and so is low-fat dairy such as plain yogurt.',
        steps: ['Roast chickpeas for a crunchy snack.', 'Add lentils to a soup.', 'Top plain yogurt with fruit.'],
      },
      es: {
        title: 'Proteína vegetal',
        body: 'Las alubias, los garbanzos y las lentejas son alimentos con proteína, igual que los lácteos bajos en grasa, como el yogur natural.',
        steps: ['Tuesta garbanzos al horno para picar.', 'Añade lentejas a una sopa.', 'Acompaña el yogur natural con fruta.'],
      },
    },
    sourceIds: ['mlp-nutrition'],
    evidence: 'established',
    foodIds: ['chickpeas', 'lentils', 'yogurt'],
  },
  {
    id: 'food-protein-each-meal',
    category: 'food',
    text: {
      en: {
        title: 'Protein through the day',
        body: 'Fish, chicken, chickpeas and yogurt are all protein foods. Spreading them across the day is an easy way to include some at each meal.',
        steps: ['Yogurt at breakfast.', 'Chickpeas or fish at lunch.', 'Chicken or legumes at dinner.'],
      },
      es: {
        title: 'Proteína a lo largo del día',
        body: 'El pescado, el pollo, los garbanzos y el yogur son alimentos con proteína. Repartirlos durante el día es una forma fácil de incluir un poco en cada comida.',
        steps: ['Yogur en el desayuno.', 'Garbanzos o pescado en la comida.', 'Pollo o legumbres en la cena.'],
      },
    },
    sourceIds: ['mlp-nutrition'],
    evidence: 'established',
    foodIds: ['fish', 'poultry', 'chickpeas', 'yogurt'],
  },
  {
    id: 'food-hydration',
    category: 'food',
    text: {
      en: {
        title: 'A glass of water nearby',
        body: "Drinking enough water every day matters, and a bit more when it's hot or you've been active.",
        steps: ['Keep a glass or bottle within reach.', 'Go easy on sugary drinks and lots of caffeine.', 'Ask a health professional how much is right for you.'],
      },
      es: {
        title: 'Un vaso de agua a mano',
        body: 'Beber suficiente agua cada día importa, y un poco más cuando hace calor o te has movido.',
        steps: ['Ten un vaso o una botella a mano.', 'Modera las bebidas azucaradas y el exceso de cafeína.', 'Pregunta en tu centro de salud cuánta es la adecuada para ti.'],
      },
    },
    sourceIds: ['mlp-dehydration'],
    evidence: 'established',
    foodIds: ['water', 'herbal-infusion'],
  },
  {
    id: 'food-bloating-gentle',
    category: 'food',
    text: {
      en: {
        title: 'Gentle on a bloated tummy',
        body: 'When you feel bloated, still drinks and eating slowly can help, as you swallow less air. Foods affect everyone differently, so notice what suits you.',
        steps: ['Choose still water or a warm infusion over fizzy drinks.', 'Eat slowly and chew well.', 'Note which foods seem to bother you.'],
      },
      es: {
        title: 'Suave con la tripa hinchada',
        body: 'Cuando notas hinchazón, las bebidas sin gas y comer despacio pueden ayudar, porque tragas menos aire. Cada alimento sienta distinto a cada persona, así que fíjate en lo que te va bien.',
        steps: ['Elige agua sin gas o una infusión templada en vez de bebidas con gas.', 'Come despacio y mastica bien.', 'Apunta qué alimentos parecen sentarte peor.'],
      },
    },
    sourceIds: ['mlp-gas'],
    evidence: 'supported',
    relevantSymptoms: ['bloating'],
    foodIds: ['water', 'herbal-infusion'],
  },
  {
    id: 'food-premenstrual-swaps',
    category: 'food',
    text: {
      en: {
        title: 'Easy swaps before your period',
        body: 'Some people find the days before their period easier with less salt, caffeine, sugar and alcohol. Small swaps are enough to see how you feel.',
        steps: ['Swap one coffee for an infusion.', 'Reach for fruit when you fancy something sweet.', 'Taste before adding salt.'],
      },
      es: {
        title: 'Pequeños cambios antes de la regla',
        body: 'A algunas personas los días antes de la regla les resultan más llevaderos con menos sal, cafeína, azúcar y alcohol. Con pequeños cambios basta para ver cómo te sientes.',
        steps: ['Cambia un café por una infusión.', 'Tira de fruta cuando te apetezca algo dulce.', 'Prueba antes de añadir sal.'],
      },
    },
    sourceIds: ['mlp-pms'],
    evidence: 'limited',
    relevantPhases: ['luteal'],
    foodIds: ['herbal-infusion', 'water', 'apple', 'berries'],
  },
  {
    id: 'food-colourful-plate',
    category: 'food',
    text: {
      en: {
        title: 'A colourful plate',
        body: 'Vegetables, fruit, whole grains and beans make a good base for most meals, with less salt and added sugar.',
        steps: ['Fill half the plate with vegetables.', 'Add a whole grain such as brown rice.', 'Finish with a piece of fruit.'],
      },
      es: {
        title: 'Un plato con color',
        body: 'Las verduras, la fruta, los cereales integrales y las legumbres son una buena base para casi cualquier comida, con menos sal y azúcar añadido.',
        steps: ['Llena medio plato de verduras.', 'Añade un cereal integral, como arroz integral.', 'Termina con una pieza de fruta.'],
      },
    },
    sourceIds: ['mlp-nutrition'],
    evidence: 'established',
    foodIds: ['carrots', 'spinach', 'brown-rice', 'chickpeas', 'apple'],
  },
];
