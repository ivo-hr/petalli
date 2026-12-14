import type { Source } from '../types';

/**
 * Every page here was opened and read on `lastChecked`; tips only say what
 * their sources say, in Petalli's own words.
 *
 * Reuse terms (checked 2026-12-14):
 * - MedlinePlus Health Topic summaries are public domain (US federal work).
 *   Credit: "Source: MedlinePlus, National Library of Medicine". Never use
 *   the A.D.A.M. encyclopedia pages (/ency/): copyrighted, no AI use.
 * - NCCIH text is public domain. Credit NCCIH as the source; no endorsement.
 * - CDC content is public domain. Credit "Source: CDC", say it's free on
 *   cdc.gov, don't change its meaning, no endorsement, no logos.
 * - EUR-Lex: the allergen list of Regulation (EU) 1169/2011, Annex II.
 * No NHS (adapted text may not be attributed to it), no BEDCA (no reuse grant).
 */
const CHECKED = '2026-12-14';
const MLP = 'MedlinePlus, U.S. National Library of Medicine';
const MLP_TERMS = 'Health Topic summary, public domain. Credit: Source: MedlinePlus, National Library of Medicine.';
const NCCIH = 'National Center for Complementary and Integrative Health (NIH)';
const NCCIH_TERMS = 'Public domain text. Credit NCCIH as the source; no endorsement implied.';
const CDC = 'Centers for Disease Control and Prevention';
const CDC_TERMS = 'Public domain. Credit "Source: CDC"; available free on cdc.gov; no endorsement implied.';

const mlp = (id: string, slug: string, title: string, titleEs: string, reviewed: string, notes = ''): Source => ({
  id,
  shortName: 'MedlinePlus',
  title,
  titleByLocale: { es: titleEs },
  organisation: MLP,
  url: `https://medlineplus.gov/${slug}.html`,
  urlByLocale: { es: `https://medlineplus.gov/spanish/${slug}.html` },
  publishedOrReviewed: reviewed,
  lastChecked: CHECKED,
  evidenceNotes: `${MLP_TERMS}${notes ? ` ${notes}` : ''}`,
});

export const sources: readonly Source[] = [
  mlp('mlp-period-pain', 'periodpain', 'Period Pain', 'Dolor menstrual', '2024-08-12', 'Heat, a warm bath, exercise, relaxation and rest; when to see a provider.'),
  mlp('mlp-pms', 'premenstrualsyndrome', 'Premenstrual Syndrome', 'Síndrome premenstrual', '2024-01-11', 'Exercise, sleep, healthy eating; less salt, caffeine, sugar and alcohol in the two weeks before a period.'),
  mlp('mlp-menstruation', 'menstruation', 'Menstruation', 'Menstruación', '2026-05-28', 'Track your period; change products often; talk to a provider about big changes, very heavy bleeding or severe pain.'),
  mlp('mlp-gas', 'gas', 'Gas', 'Gas', '2023-03-21', 'Water and non-fizzy drinks, eating slowly; foods affect people differently.'),
  mlp('mlp-constipation', 'constipation', 'Constipation', 'Estreñimiento', '2025-07-21', 'Fibre-rich fruit, vegetables and grains, plenty of liquids, exercise, not delaying.'),
  mlp('mlp-headache', 'headache', 'Headache', 'Dolor de cabeza', '2025-11-19', 'Stress, tight muscles, poor sleep, missed meals and alcohol; when to get help right away.'),
  mlp('mlp-sleep', 'healthysleep', 'Healthy Sleep', 'Dormir bien', '2025-12-09', 'Regular times; cool, dark, quiet room; no screens; caffeine and alcohol; get up after 20 minutes awake.'),
  mlp('mlp-vaginal', 'vaginaldiseases', 'Vaginal Diseases', 'Enfermedades de la vagina', '2024-08-05', 'Itching, burning, pain, abnormal bleeding and discharge; treatment depends on the cause.'),
  mlp('mlp-acne', 'acne', 'Acne', 'Acné', '2024-10-12', 'Clean gently, try not to touch, avoid the sun; stress can make it worse.'),
  mlp('mlp-iron', 'iron', 'Iron', 'Hierro en la dieta', '2024-06-24', 'Iron foods: lean meat, seafood, poultry, white beans, lentils, spinach, kidney beans, peas, nuts. The Spanish page is "Hierro en la dieta".'),
  mlp('mlp-fiber', 'dietaryfiber', 'Dietary Fiber', 'Fibra en la dieta', '2023-04-25', 'Whole grains, nuts and seeds, fruit and vegetables; add fibre slowly (gas, bloating).'),
  mlp('mlp-dehydration', 'dehydration', 'Dehydration', 'Deshidratación', '2023-12-29', 'Water every day, more in heat and exercise; go easy on sugary drinks and caffeine.'),
  mlp('mlp-nutrition', 'nutrition', 'Nutrition', 'Nutrición', '2026-09-29', 'Protein: lean meats, poultry, fish, beans, low-fat dairy; vegetables, fruit, whole grains; less salt and added sugar.'),
  mlp('mlp-exercise', 'exerciseandphysicalfitness', 'Exercise and Physical Fitness', 'Ejercicio y estado físico', '2025-09-15', 'Build up slowly; short sessions count; stop for pain, extreme breathlessness or dizziness.'),
  mlp('mlp-exercise-benefits', 'benefitsofexercise', 'Benefits of Exercise', 'Beneficios del ejercicio', '2025-09-15', 'Even 5 minutes helps; stairs, music, company. Mood benefits worded as "may".'),
  mlp('mlp-back-pain', 'backpain', 'Back Pain', 'Dolor de espalda', '2025-06-29', 'Short rest, more than 1–2 days in bed can make it worse; hot or cold packs; see a provider if severe or not better after 3 days.'),
  mlp('mlp-stress', 'stress', 'Stress', 'Estrés', '2023-10-20', 'A daily walk, breathing, meditation, muscle relaxation, sleep, less caffeine, priorities, support; get help after 2 weeks or right away for thoughts of suicide.'),
  mlp('mlp-anxiety', 'anxiety', 'Anxiety', 'Ansiedad', '2023-10-17', 'Caffeine can make it worse; persistent anxiety that disrupts life needs professional help.'),
  mlp('mlp-mental-health', 'howtoimprovementalhealth', 'How to Improve Mental Health', 'Cómo mejorar la salud mental', '2025-12-02', 'Meditation on the breath, letting thoughts pass; muscle relaxation, slow deep breathing; connection.'),
  {
    id: 'nccih-yoga',
    shortName: 'NCCIH',
    title: 'Yoga: Effectiveness and Safety',
    organisation: NCCIH,
    url: 'https://www.nccih.nih.gov/health/yoga-what-you-need-to-know',
    lastChecked: CHECKED,
    evidenceNotes: `${NCCIH_TERMS} "May help" stress, mood, sleep; beginners avoid headstands, shoulder stands, lotus and forceful breathing; hot yoga risks overheating. Page date not shown in the text read.`,
  },
  {
    id: 'nccih-relaxation',
    shortName: 'NCCIH',
    title: 'Relaxation Techniques: What You Need To Know',
    organisation: NCCIH,
    url: 'https://www.nccih.nih.gov/health/relaxation-techniques-what-you-need-to-know',
    lastChecked: CHECKED,
    evidenceNotes: `${NCCIH_TERMS} Evidence mostly "might help"; generally safe; some people feel more anxious. Page date not shown in the text read.`,
  },
  {
    id: 'nccih-meditation',
    shortName: 'NCCIH',
    title: 'Meditation and Mindfulness: Effectiveness and Safety',
    organisation: NCCIH,
    url: 'https://www.nccih.nih.gov/health/meditation-and-mindfulness-what-you-need-to-know',
    publishedOrReviewed: '2022-06-01',
    lastChecked: CHECKED,
    evidenceNotes: `${NCCIH_TERMS} "May help" stress, anxiety, sleep; much research preliminary; some people report negative effects. Last updated June 2022.`,
  },
  {
    id: 'cdc-adults',
    shortName: 'CDC',
    title: 'Adult Activity: An Overview',
    organisation: CDC,
    url: 'https://www.cdc.gov/physical-activity-basics/guidelines/adults.html',
    publishedOrReviewed: '2023-12-20',
    lastChecked: CHECKED,
    evidenceNotes: `${CDC_TERMS} 150 min/week moderate activity, strength on 2+ days, can be split; any activity beats none.`,
  },
  {
    id: 'cdc-benefits',
    shortName: 'CDC',
    title: 'Benefits of Physical Activity',
    organisation: CDC,
    url: 'https://www.cdc.gov/physical-activity-basics/benefits/index.html',
    publishedOrReviewed: '2025-12-04',
    lastChecked: CHECKED,
    evidenceNotes: `${CDC_TERMS} Less short-term anxiety after a session; better sleep; brisk walking generally safe.`,
  },
  {
    id: 'eu-1169-allergens',
    shortName: 'EUR-Lex',
    title: 'Regulation (EU) No 1169/2011, Annex II: substances or products causing allergies or intolerances',
    organisation: 'European Union',
    url: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32011R1169',
    urlByLocale: { es: 'https://eur-lex.europa.eu/legal-content/ES/TXT/?uri=CELEX:32011R1169' },
    lastChecked: CHECKED,
    evidenceNotes:
      'The 14 allergen groups behind every food\'s allergen list. The EUR-Lex page did not load for the automated check (empty response): to be confirmed by hand.',
  },
];
