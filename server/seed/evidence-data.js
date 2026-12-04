// TRUTHSCAN seed knowledge base.
//
// RULES FOR EDITING THIS FILE
// - Every statement must come from the cited source. Do not add a statement you cannot cite.
// - DOIs marked verified:true were confirmed against Crossref (title + journal) on CHECKED.
// - Sources with verified:false are well-known official pages whose links could not be
//   automatically checked from the build environment; they are shown with a
//   "link not yet verified" note in the app until an editor confirms them.
// - Keep hazard (can something cause harm?) separate from risk (does it, at real exposure?).

export const CHECKED = '2026-12-04';

export const sources = [
  // ---- Databases / APIs
  { id: 'openfoodfacts', name: 'Open Food Facts product database', publisher: 'Open Food Facts', url: 'https://world.openfoodfacts.org', type: 'database', verified: true },
  { id: 'openfda-enforcement', name: 'openFDA Food Enforcement Reports', publisher: 'U.S. Food and Drug Administration', url: 'https://open.fda.gov/apis/food/enforcement/', type: 'database', verified: false },
  { id: 'off-nova', name: 'NOVA food processing classification (Open Food Facts)', publisher: 'Open Food Facts', url: 'https://world.openfoodfacts.org/nova', type: 'database', verified: true },

  // ---- Classification lists / regulations (links not auto-checked)
  { id: 'iarc-list', name: 'IARC Monographs – List of Classifications', publisher: 'International Agency for Research on Cancer (WHO)', url: 'https://monographs.iarc.who.int/list-of-classifications/', type: 'classification_list', verified: false },
  { id: 'eu-1333-2008', name: 'Regulation (EC) No 1333/2008 on food additives (incl. Annex V labelling)', publisher: 'European Union', url: 'https://eur-lex.europa.eu/eli/reg/2008/1333/oj', type: 'regulation', published: '2008-12', verified: false },
  { id: 'eu-2022-63', name: 'Commission Regulation (EU) 2022/63 (withdrawal of E 171)', publisher: 'European Union', url: 'https://eur-lex.europa.eu/eli/reg/2022/63/oj', type: 'regulation', published: '2022-01', verified: false },
  { id: 'eu-2023-915', name: 'Commission Regulation (EU) 2023/915 on maximum levels for certain contaminants in food', publisher: 'European Union', url: 'https://eur-lex.europa.eu/eli/reg/2023/915/oj', type: 'regulation', published: '2023-05', verified: false },
  { id: 'cfr-73-575', name: '21 CFR 73.575 – Titanium dioxide (color additive)', publisher: 'U.S. eCFR', url: 'https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-73/subpart-A/section-73.575', type: 'regulation', verified: false },
  { id: 'fda-red3-2025', name: 'FDA to revoke authorization for the use of Red No. 3 in food and ingested drugs', publisher: 'U.S. Food and Drug Administration', url: 'https://www.fda.gov/food/food-additives-petitions/fda-revoke-authorization-use-red-no-3-food-and-ingested-drugs', type: 'regulation', published: '2025-01', verified: false },
  { id: 'fda-bvo', name: 'Brominated Vegetable Oil (BVO)', publisher: 'U.S. Food and Drug Administration', url: 'https://www.fda.gov/food/food-additives-petitions/brominated-vegetable-oil-bvo', type: 'regulation', published: '2024-07', verified: false },
  { id: 'who-aspartame-2023', name: 'Aspartame hazard and risk assessment results released (IARC & JECFA)', publisher: 'World Health Organization', url: 'https://www.who.int/news/item/14-07-2023-aspartame-hazard-and-risk-assessment-results-released', type: 'regulatory_opinion', published: '2023-07', verified: false },
  { id: 'who-sugars-2015', name: 'Guideline: Sugars intake for adults and children', publisher: 'World Health Organization', url: 'https://www.who.int/publications/i/item/9789241549028', type: 'regulatory_opinion', published: '2015-03', verified: false },
  { id: 'who-salt', name: 'Salt reduction – fact sheet', publisher: 'World Health Organization', url: 'https://www.who.int/news-room/fact-sheets/detail/salt-reduction', type: 'regulatory_opinion', verified: false },
  { id: 'uk-fop-2016', name: 'Front of pack nutrition labelling guidance (traffic-light thresholds)', publisher: 'UK Department of Health and Social Care / Food Standards Agency', url: 'https://www.gov.uk/government/publications/front-of-pack-nutrition-labelling-guidance', type: 'regulation', verified: false },
  { id: 'who-microplastics-2019', name: 'Microplastics in drinking-water', publisher: 'World Health Organization', url: 'https://www.who.int/publications/i/item/9789241516198', type: 'regulatory_opinion', published: '2019-08', verified: false },
  { id: 'fda-closer-to-zero', name: 'Closer to Zero: Reducing Childhood Exposure to Contaminants from Foods', publisher: 'U.S. Food and Drug Administration', url: 'https://www.fda.gov/food/environmental-contaminants-food/closer-zero-reducing-childhood-exposure-contaminants-foods', type: 'regulation', verified: false },

  // ---- EFSA scientific opinions (DOIs verified against Crossref)
  { id: 'efsa-e171-2021', name: 'Safety assessment of titanium dioxide (E171) as a food additive', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2021.6585', published: '2021-05', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e951-2013', name: 'Scientific Opinion on the re-evaluation of aspartame (E 951) as a food additive', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2013.3496', published: '2013-12', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e250-2017', name: 'Re-evaluation of potassium nitrite (E 249) and sodium nitrite (E 250) as food additives', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2017.4786', published: '2017-06', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e251-2017', name: 'Re-evaluation of sodium nitrate (E 251) and potassium nitrate (E 252) as food additives', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2017.4787', published: '2017-06', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e621-2017', name: 'Re-evaluation of glutamic acid (E 620) and glutamates (E 621–625) as food additives', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2017.4910', published: '2017-07', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e407-2018', name: 'Re-evaluation of carrageenan (E 407) and processed Eucheuma seaweed (E 407a) as food additives', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2018.5238', published: '2018-04', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e211-2016', name: 'Re-evaluation of benzoic acid (E 210) and benzoates (E 211–213) as food additives', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2016.4433', published: '2016-03', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e202-2015', name: 'Re-evaluation of sorbic acid (E 200), potassium sorbate (E 202) and calcium sorbate (E 203)', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2015.4144', published: '2015-06', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e129-2009', name: 'Scientific Opinion on the re-evaluation of Allura Red AC (E 129) as a food additive', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2009.1327', published: '2009-11', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e102-2009', name: 'Scientific Opinion on the re-evaluation of Tartrazine (E 102)', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2009.1331', published: '2009-11', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e110-2009', name: 'Scientific Opinion on the re-evaluation of Sunset Yellow FCF (E 110) as a food additive', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2009.1330', published: '2009-11', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e127-2011', name: 'Scientific Opinion on the re-evaluation of Erythrosine (E 127) as a food additive', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2011.1854', published: '2011-01', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e150-2011', name: 'Scientific Opinion on the re-evaluation of caramel colours (E 150 a,b,c,d) as food additives', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2011.2004', published: '2011-03', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e320-2011', name: 'Scientific Opinion on the re-evaluation of butylated hydroxyanisole – BHA (E 320)', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2011.2392', published: '2011-10', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e321-2012', name: 'Scientific Opinion on the re-evaluation of butylated hydroxytoluene BHT (E 321)', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2012.2588', published: '2012-03', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e433-2015', name: 'Scientific Opinion on the re-evaluation of polysorbates (E 432–436) as food additives', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2015.4152', published: '2015-07', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e322-2017', name: 'Re-evaluation of lecithins (E 322) as a food additive', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2017.4742', published: '2017-04', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e415-2017', name: 'Re-evaluation of xanthan gum (E 415) as a food additive', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2017.4909', published: '2017-07', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e412-2017', name: 'Re-evaluation of guar gum (E 412) as a food additive', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2017.4669', published: '2017-02', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e471-2017', name: 'Re-evaluation of mono- and di-glycerides of fatty acids (E 471) as food additives', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2017.5045', published: '2017-11', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-e338-2019', name: 'Re-evaluation of phosphoric acid–phosphates (E 338–341, E 343, E 450–452) as food additives', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2019.5674', published: '2019-06', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-mcpd-2016', name: 'Risks for human health related to the presence of 3- and 2-MCPD, their fatty acid esters, and glycidyl fatty acid esters in food', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2016.4426', published: '2016-05', type: 'regulatory_opinion', verified: true },
  { id: 'efsa-glyphosate-2023', name: 'Peer review of the pesticide risk assessment of the active substance glyphosate', publisher: 'EFSA Journal', doi: '10.2903/j.efsa.2023.8164', published: '2023-07', type: 'regulatory_opinion', verified: true },

  // ---- Peer-reviewed research (DOIs verified against Crossref)
  { id: 'iarc-tio2-2006', name: 'Carcinogenicity of carbon black, titanium dioxide, and talc (Baan et al.)', publisher: 'The Lancet Oncology', doi: '10.1016/S1470-2045(06)70651-9', published: '2006-04', type: 'research', verified: true },
  { id: 'iarc-aspartame-2023', name: 'Carcinogenicity of aspartame, methyleugenol, and isoeugenol (Riboli et al.)', publisher: 'The Lancet Oncology', doi: '10.1016/S1470-2045(23)00341-8', published: '2023-08', type: 'research', verified: true },
  { id: 'iarc-meat-2015', name: 'Carcinogenicity of consumption of red and processed meat (Bouvard et al.)', publisher: 'The Lancet Oncology', doi: '10.1016/S1470-2045(15)00444-1', published: '2015-12', type: 'research', verified: true },
  { id: 'iarc-glyphosate-2015', name: 'Carcinogenicity of tetrachlorvinphos, parathion, malathion, diazinon, and glyphosate (Guyton et al.)', publisher: 'The Lancet Oncology', doi: '10.1016/S1470-2045(15)70134-8', published: '2015-05', type: 'research', verified: true },
  { id: 'mccann-2007', name: 'Food additives and hyperactive behaviour in 3-year-old and 8/9-year-old children in the community (McCann et al.)', publisher: 'The Lancet', doi: '10.1016/S0140-6736(07)61306-3', published: '2007-11', type: 'research', verified: true },
  { id: 'chassaing-2015', name: 'Dietary emulsifiers impact the mouse gut microbiota promoting colitis and metabolic syndrome (Chassaing et al.)', publisher: 'Nature', doi: '10.1038/nature14232', published: '2015-02', type: 'research', verified: true },
  { id: 'lane-2024', name: 'Ultra-processed food exposure and adverse health outcomes: umbrella review of epidemiological meta-analyses (Lane et al.)', publisher: 'BMJ', doi: '10.1136/bmj-2023-077310', published: '2024-02', type: 'research', verified: true },
];

// Shorthand builders
const ev = (kind, source, statement, opts = {}) => ({ kind, source, statement, concern: 'none', level: 'Established', ...opts });

export const ingredients = [
  {
    id: 'e171-titanium-dioxide', name: 'Titanium dioxide', e: 'E171', category: 'Colour',
    aliases: ['titanium dioxide', 'dioxyde de titane', 'titandioxid', 'ci 77891', 'color: titanium dioxide', 'colour: titanium dioxide'],
    evidence: [
      ev('identity', 'efsa-e171-2021', 'Titanium dioxide (TiO2) is a white pigment authorised in the past in the EU as a food colour (E 171).'),
      ev('function', 'efsa-e171-2021', 'Used to make foods white or opaque, for example in confectionery, icings and coatings.'),
      ev('regulatory', 'efsa-e171-2021', 'In 2021 EFSA concluded that E 171 can no longer be considered safe as a food additive, because a concern for genotoxicity (damage to genetic material) could not be ruled out. No acceptable daily intake could be established.',
        { agency: 'EFSA', concern: 'serious', level: 'Suspected', hazard: 'EFSA could not rule out genotoxicity, so no safe intake level could be set. This is a precautionary conclusion, not proof of harm at the amounts found in food.' }),
      ev('regulatory', 'eu-2022-63', 'Following the EFSA opinion, the EU withdrew the authorisation of E 171 as a food additive (Commission Regulation (EU) 2022/63).', { agency: 'EU', concern: 'serious' }),
      ev('regulatory', 'iarc-tio2-2006', 'IARC classified titanium dioxide as "possibly carcinogenic to humans" (Group 2B), based on studies of inhaled titanium dioxide dust in rats.',
        { agency: 'IARC', classification: 'Group 2B', concern: 'caution', level: 'Limited', hazard: 'The IARC classification concerns inhaled dust (mainly occupational exposure), not eating it. A hazard classification does not say how likely harm is at food exposure levels.' }),
      ev('regulatory', 'cfr-73-575', 'In the United States, titanium dioxide remains a permitted color additive in food, at no more than 1% by weight of the food.', { agency: 'FDA' }),
    ],
  },
  {
    id: 'e951-aspartame', name: 'Aspartame', e: 'E951', category: 'Sweetener',
    aliases: ['aspartame', 'aspartam'],
    evidence: [
      ev('identity', 'efsa-e951-2013', 'Aspartame is a low-calorie intense sweetener made from two amino acids (aspartic acid and phenylalanine).'),
      ev('function', 'efsa-e951-2013', 'Used to sweeten foods and drinks with very few calories, for example "diet" or "zero sugar" products.'),
      ev('intake', 'efsa-e951-2013', 'EFSA set an acceptable daily intake (ADI) of 40 mg per kg of body weight per day and concluded that aspartame is safe for the general population at this level.', { agency: 'EFSA' }),
      ev('intake', 'efsa-e951-2013', 'The ADI does not apply to people with phenylketonuria (PKU), who must strictly limit phenylalanine; products containing aspartame carry a phenylalanine warning in many countries.',
        { agency: 'EFSA', concern: 'caution', hazard: 'This applies to people with PKU only.' }),
      ev('regulatory', 'iarc-aspartame-2023', 'In 2023 IARC classified aspartame as "possibly carcinogenic to humans" (Group 2B), based on limited evidence for liver cancer in humans.',
        { agency: 'IARC', classification: 'Group 2B', concern: 'caution', level: 'Limited', hazard: 'Group 2B means limited evidence that it can cause cancer under some conditions (hazard). It says nothing about how likely harm is at normal intake (risk).' }),
      ev('regulatory', 'who-aspartame-2023', 'In the same 2023 review, the WHO/FAO expert committee (JECFA) found no convincing reason to change its acceptable daily intake of 40 mg/kg body weight per day.', { agency: 'JECFA (WHO/FAO)' }),
    ],
  },
  {
    id: 'e250-sodium-nitrite', name: 'Sodium nitrite', e: 'E250', category: 'Preservative',
    aliases: ['sodium nitrite', 'nitrite de sodium', 'natriumnitrit', 'potassium nitrite', 'e249', 'nitrite curing salt', 'curing salt'],
    evidence: [
      ev('identity', 'efsa-e250-2017', 'Sodium nitrite (E 250) and potassium nitrite (E 249) are salts used as preservatives, mainly in cured meat products.'),
      ev('function', 'efsa-e250-2017', 'Added to cured meats to help prevent growth of harmful bacteria (including Clostridium botulinum) and to keep the pink colour.'),
      ev('intake', 'efsa-e250-2017', 'EFSA set an acceptable daily intake of 0.07 mg per kg of body weight per day for nitrite (expressed as nitrite ion).', { agency: 'EFSA' }),
      ev('research', 'efsa-e250-2017', 'EFSA noted that nitrite added to meat can contribute to the formation of nitrosamines, some of which cause cancer in animals.',
        { agency: 'EFSA', concern: 'caution', level: 'Limited', hazard: 'Formation depends on the product, cooking and amount eaten.' }),
      ev('regulatory', 'iarc-list', 'IARC classifies "ingested nitrate or nitrite under conditions that result in endogenous nitrosation" as probably carcinogenic to humans (Group 2A).',
        { agency: 'IARC', classification: 'Group 2A', concern: 'caution', level: 'Limited', hazard: 'This describes a hazard under specific conditions in the body, not a measured risk from one product.' }),
      ev('research', 'iarc-meat-2015', 'IARC classified processed meat as carcinogenic to humans (Group 1), based on evidence for colorectal cancer.',
        { agency: 'IARC', classification: 'Group 1 (processed meat)', concern: 'caution', hazard: 'This classification applies to processed meat as a food category, not to nitrite alone, and it reflects strength of evidence, not size of risk.' }),
    ],
  },
  {
    id: 'e251-sodium-nitrate', name: 'Sodium nitrate', e: 'E251', category: 'Preservative',
    aliases: ['sodium nitrate', 'potassium nitrate', 'e252', 'nitrate de sodium'],
    evidence: [
      ev('identity', 'efsa-e251-2017', 'Sodium nitrate (E 251) and potassium nitrate (E 252) are preservatives used mainly in cured meats and some cheeses.'),
      ev('intake', 'efsa-e251-2017', 'EFSA set an acceptable daily intake of 3.7 mg per kg of body weight per day for nitrate (expressed as nitrate ion).', { agency: 'EFSA' }),
      ev('regulatory', 'iarc-list', 'IARC classifies "ingested nitrate or nitrite under conditions that result in endogenous nitrosation" as probably carcinogenic to humans (Group 2A).',
        { agency: 'IARC', classification: 'Group 2A', concern: 'caution', level: 'Limited', hazard: 'Hazard under specific conditions; not a product-level risk estimate.' }),
    ],
  },
  {
    id: 'e621-monosodium-glutamate', name: 'Monosodium glutamate (MSG)', e: 'E621', category: 'Flavour enhancer',
    aliases: ['monosodium glutamate', 'msg', 'glutamate monosodique', 'mononatriumglutamat', 'sodium glutamate', 'flavour enhancer: monosodium glutamate', 'flavor enhancer: monosodium glutamate'],
    evidence: [
      ev('identity', 'efsa-e621-2017', 'Monosodium glutamate is the sodium salt of glutamic acid, an amino acid that also occurs naturally in many foods.'),
      ev('function', 'efsa-e621-2017', 'Used as a flavour enhancer to give a savoury ("umami") taste.'),
      ev('intake', 'efsa-e621-2017', 'EFSA set a group acceptable daily intake of 30 mg per kg of body weight per day for glutamic acid and glutamates (E 620–625), and noted that estimated exposure could exceed this level for some high consumers.', { agency: 'EFSA', concern: 'caution', level: 'Limited', hazard: 'Relevant to total daily intake from all foods, not to a single product.' }),
    ],
  },
  {
    id: 'e407-carrageenan', name: 'Carrageenan', e: 'E407', category: 'Thickener / stabiliser',
    aliases: ['carrageenan', 'carraghénanes', 'carraghenane', 'carrageen', 'carragenan', 'e407a', 'processed eucheuma seaweed'],
    evidence: [
      ev('identity', 'efsa-e407-2018', 'Carrageenan is a thickener extracted from red seaweed.'),
      ev('function', 'efsa-e407-2018', 'Used to thicken, gel and stabilise foods such as dairy desserts, plant-based drinks and processed meats.'),
      ev('regulatory', 'efsa-e407-2018', 'EFSA (2018) found no indication of a safety concern at reported uses and levels, but because of data gaps set only a temporary group ADI of 75 mg/kg body weight per day and asked for more data.',
        { agency: 'EFSA', concern: 'caution', level: 'Limited', hazard: 'Temporary ADI reflects missing data, not demonstrated harm.' }),
      ev('regulatory', 'iarc-list', 'IARC classifies degraded carrageenan (poligeenan) as possibly carcinogenic (Group 2B); food-grade carrageenan itself is in Group 3 (not classifiable).',
        { agency: 'IARC', classification: 'Group 3 (carrageenan); Group 2B (degraded form)', hazard: 'Degraded carrageenan (poligeenan) is a different substance and is not the food additive.' }),
    ],
  },
  {
    id: 'e211-sodium-benzoate', name: 'Sodium benzoate', e: 'E211', category: 'Preservative',
    aliases: ['sodium benzoate', 'benzoate de sodium', 'natriumbenzoat', 'benzoic acid', 'e210', 'potassium benzoate', 'e212'],
    evidence: [
      ev('identity', 'efsa-e211-2016', 'Sodium benzoate (E 211) is the sodium salt of benzoic acid (E 210), used as a preservative.'),
      ev('function', 'efsa-e211-2016', 'Prevents growth of moulds, yeasts and bacteria in acidic foods and drinks such as soft drinks, sauces and pickles.'),
      ev('intake', 'efsa-e211-2016', 'EFSA set a group acceptable daily intake of 5 mg per kg of body weight per day for benzoic acid and its salts.', { agency: 'EFSA' }),
      ev('research', 'mccann-2007', 'A 2007 randomised trial in children found that drinks containing mixtures of certain artificial colours plus sodium benzoate were associated with increased hyperactive behaviour.',
        { concern: 'caution', level: 'Limited', hazard: 'The study tested mixtures, so the effect of sodium benzoate alone cannot be separated out.' }),
    ],
  },
  {
    id: 'e202-potassium-sorbate', name: 'Potassium sorbate', e: 'E202', category: 'Preservative',
    aliases: ['potassium sorbate', 'sorbate de potassium', 'kaliumsorbat', 'sorbic acid', 'e200'],
    evidence: [
      ev('identity', 'efsa-e202-2015', 'Potassium sorbate (E 202) is the potassium salt of sorbic acid (E 200), a preservative.'),
      ev('function', 'efsa-e202-2015', 'Prevents growth of moulds and yeasts, for example in cheese, baked goods and drinks.'),
      ev('intake', 'efsa-e202-2015', 'In 2015 EFSA set a temporary group acceptable daily intake of 3 mg per kg of body weight per day for sorbic acid and potassium sorbate, pending further data.', { agency: 'EFSA', level: 'Limited' }),
    ],
  },
  {
    id: 'e129-allura-red', name: 'Allura Red AC', e: 'E129', category: 'Colour',
    aliases: ['allura red', 'allura red ac', 'red 40', 'fd&c red no. 40', 'red no. 40', 'fd&c red 40'],
    evidence: [
      ev('identity', 'efsa-e129-2009', 'Allura Red AC (E 129; "Red 40" in the US) is a synthetic red azo dye.'),
      ev('function', 'efsa-e129-2009', 'Used to colour foods and drinks red.'),
      ev('intake', 'efsa-e129-2009', 'EFSA set an acceptable daily intake of 7 mg per kg of body weight per day.', { agency: 'EFSA' }),
      ev('regulatory', 'eu-1333-2008', 'In the EU, foods containing E 129 must carry the label: "may have an adverse effect on activity and attention in children".', { agency: 'EU', concern: 'caution', level: 'Limited' }),
      ev('research', 'mccann-2007', 'A 2007 randomised trial found mixtures of artificial colours (including Allura Red) with sodium benzoate were associated with increased hyperactive behaviour in some children.',
        { concern: 'caution', level: 'Limited', hazard: 'Effects were small and seen with mixtures; EFSA judged the evidence limited.' }),
    ],
  },
  {
    id: 'e102-tartrazine', name: 'Tartrazine', e: 'E102', category: 'Colour',
    aliases: ['tartrazine', 'yellow 5', 'fd&c yellow no. 5', 'yellow no. 5', 'tartrazin'],
    evidence: [
      ev('identity', 'efsa-e102-2009', 'Tartrazine (E 102; "Yellow 5" in the US) is a synthetic yellow azo dye.'),
      ev('intake', 'efsa-e102-2009', 'EFSA set an acceptable daily intake of 7.5 mg per kg of body weight per day, and noted that tartrazine may cause intolerance reactions in a small number of sensitive people.', { agency: 'EFSA', concern: 'caution', level: 'Limited' }),
      ev('regulatory', 'eu-1333-2008', 'In the EU, foods containing E 102 must carry the label: "may have an adverse effect on activity and attention in children".', { agency: 'EU', concern: 'caution', level: 'Limited' }),
      ev('research', 'mccann-2007', 'Tartrazine was one of the colours in the mixtures tested in the 2007 Southampton hyperactivity trial.', { concern: 'caution', level: 'Limited', hazard: 'Mixture study; individual effect not isolated.' }),
    ],
  },
  {
    id: 'e110-sunset-yellow', name: 'Sunset Yellow FCF', e: 'E110', category: 'Colour',
    aliases: ['sunset yellow', 'sunset yellow fcf', 'yellow 6', 'fd&c yellow no. 6', 'yellow no. 6'],
    evidence: [
      ev('identity', 'efsa-e110-2009', 'Sunset Yellow FCF (E 110; "Yellow 6" in the US) is a synthetic orange-yellow azo dye.'),
      ev('regulatory', 'efsa-e110-2009', 'EFSA re-evaluated Sunset Yellow FCF in 2009 and lowered its acceptable daily intake on a temporary basis.', { agency: 'EFSA', level: 'Limited' }),
      ev('regulatory', 'eu-1333-2008', 'In the EU, foods containing E 110 must carry the label: "may have an adverse effect on activity and attention in children".', { agency: 'EU', concern: 'caution', level: 'Limited' }),
      ev('research', 'mccann-2007', 'Sunset Yellow was one of the colours in the mixtures tested in the 2007 Southampton hyperactivity trial.', { concern: 'caution', level: 'Limited', hazard: 'Mixture study; individual effect not isolated.' }),
    ],
  },
  {
    id: 'e127-erythrosine', name: 'Erythrosine (Red No. 3)', e: 'E127', category: 'Colour',
    aliases: ['erythrosine', 'erythrosin', 'red 3', 'fd&c red no. 3', 'red no. 3'],
    evidence: [
      ev('identity', 'efsa-e127-2011', 'Erythrosine (E 127; "FD&C Red No. 3" in the US) is a synthetic cherry-pink dye containing iodine.'),
      ev('intake', 'efsa-e127-2011', 'EFSA confirmed an acceptable daily intake of 0.1 mg per kg of body weight per day.', { agency: 'EFSA' }),
      ev('regulatory', 'fda-red3-2025', 'In January 2025 the FDA revoked the authorization of FD&C Red No. 3 in food and ingested drugs under the Delaney Clause, because it caused cancer in male rats; food manufacturers were given until January 2027 to reformulate.',
        { agency: 'FDA', concern: 'serious', level: 'Suspected', hazard: 'FDA stated the rat effect occurs through a hormonal mechanism specific to male rats; the revocation is legally required by the Delaney Clause rather than based on observed harm in people.' }),
    ],
  },
  {
    id: 'e150d-caramel-colour', name: 'Caramel colours (E150a–d)', e: 'E150', category: 'Colour',
    aliases: ['caramel color', 'caramel colour', 'caramel', 'e150a', 'e150b', 'e150c', 'e150d', 'sulphite ammonia caramel', 'ammonia caramel', 'plain caramel', 'colour: caramel', 'color: caramel'],
    evidence: [
      ev('identity', 'efsa-e150-2011', 'Caramel colours are brown colours made by heating sugars, in four classes (E 150a plain, E 150b caustic sulphite, E 150c ammonia, E 150d sulphite ammonia).'),
      ev('function', 'efsa-e150-2011', 'Used to give a brown colour to drinks such as colas, sauces, baked goods and confectionery.'),
      ev('intake', 'efsa-e150-2011', 'EFSA set a group acceptable daily intake of 300 mg per kg of body weight per day for caramel colours, with a lower individual ADI of 100 mg/kg body weight per day for E 150c.', { agency: 'EFSA' }),
      ev('regulatory', 'iarc-list', 'IARC classifies 4-methylimidazole (4-MEI), a by-product that can form in ammonia-based caramel colours (E 150c, E 150d), as possibly carcinogenic to humans (Group 2B).',
        { agency: 'IARC', classification: 'Group 2B (4-MEI)', concern: 'caution', level: 'Limited', hazard: 'Applies to a by-product whose amount varies; plain caramel (E 150a) is not made with ammonia.' }),
    ],
  },
  {
    id: 'e320-bha', name: 'Butylated hydroxyanisole (BHA)', e: 'E320', category: 'Antioxidant',
    aliases: ['bha', 'butylated hydroxyanisole', 'butylhydroxyanisol'],
    evidence: [
      ev('identity', 'efsa-e320-2011', 'BHA is a synthetic antioxidant.'),
      ev('function', 'efsa-e320-2011', 'Slows fats and oils from going rancid.'),
      ev('intake', 'efsa-e320-2011', 'EFSA set an acceptable daily intake of 1.0 mg per kg of body weight per day.', { agency: 'EFSA' }),
      ev('regulatory', 'iarc-list', 'IARC classifies BHA as possibly carcinogenic to humans (Group 2B), based on animal studies.',
        { agency: 'IARC', classification: 'Group 2B', concern: 'caution', level: 'Limited', hazard: 'Based on animal studies; human relevance and dose matter.' }),
    ],
  },
  {
    id: 'e321-bht', name: 'Butylated hydroxytoluene (BHT)', e: 'E321', category: 'Antioxidant',
    aliases: ['bht', 'butylated hydroxytoluene', 'butylhydroxytoluol'],
    evidence: [
      ev('identity', 'efsa-e321-2012', 'BHT is a synthetic antioxidant.'),
      ev('intake', 'efsa-e321-2012', 'EFSA set an acceptable daily intake of 0.25 mg per kg of body weight per day.', { agency: 'EFSA' }),
      ev('regulatory', 'iarc-list', 'IARC lists BHT in Group 3 ("not classifiable as to its carcinogenicity to humans").', { agency: 'IARC', classification: 'Group 3' }),
    ],
  },
  {
    id: 'e433-polysorbate-80', name: 'Polysorbate 80', e: 'E433', category: 'Emulsifier',
    aliases: ['polysorbate 80', 'polysorbate', 'polyoxyethylene sorbitan monooleate', 'e432', 'e434', 'e435', 'e436', 'tween 80'],
    evidence: [
      ev('identity', 'efsa-e433-2015', 'Polysorbates (E 432–436) are synthetic emulsifiers.'),
      ev('function', 'efsa-e433-2015', 'Help mix oil and water, for example in ice cream, sauces and dressings.'),
      ev('intake', 'efsa-e433-2015', 'EFSA set a group acceptable daily intake of 25 mg per kg of body weight per day for polysorbates.', { agency: 'EFSA' }),
      ev('research', 'chassaing-2015', 'A 2015 study in mice found that polysorbate 80 and carboxymethylcellulose altered gut bacteria and promoted low-grade inflammation and metabolic changes.',
        { concern: 'caution', level: 'Limited', hazard: 'Animal study at controlled doses; effects in humans eating normal diets are not established.' }),
    ],
  },
  {
    id: 'e466-carboxymethylcellulose', name: 'Carboxymethylcellulose (CMC)', e: 'E466', category: 'Thickener / emulsifier',
    aliases: ['carboxymethylcellulose', 'carboxymethyl cellulose', 'cellulose gum', 'sodium carboxymethylcellulose', 'cmc'],
    evidence: [
      ev('identity', 'chassaing-2015', 'Carboxymethylcellulose is a cellulose-derived thickener and emulsifier.'),
      ev('research', 'chassaing-2015', 'A 2015 study in mice found that carboxymethylcellulose and polysorbate 80 altered gut bacteria and promoted low-grade inflammation and metabolic changes.',
        { concern: 'caution', level: 'Limited', hazard: 'Animal study; human relevance not established.' }),
    ],
  },
  {
    id: 'e322-lecithins', name: 'Lecithins', e: 'E322', category: 'Emulsifier',
    aliases: ['lecithin', 'lecithins', 'soy lecithin', 'soya lecithin', 'sunflower lecithin', 'lécithine', 'lécithines', 'lécithine de soja', 'lecithine', 'lezithin', 'lecitina', 'emulsifier: lecithin', 'emulsifier: soy lecithin', 'emulsifier: lecithins', 'e322i'],
    evidence: [
      ev('identity', 'efsa-e322-2017', 'Lecithins are naturally occurring fatty substances, usually obtained from soy, sunflower or rapeseed.'),
      ev('function', 'efsa-e322-2017', 'Used as emulsifiers to keep fat and water mixed, e.g. in chocolate and spreads.'),
      ev('regulatory', 'efsa-e322-2017', 'EFSA (2017) found no need for a numerical acceptable daily intake and no safety concern at reported uses.', { agency: 'EFSA' }),
    ],
  },
  {
    id: 'e415-xanthan-gum', name: 'Xanthan gum', e: 'E415', category: 'Thickener',
    aliases: ['xanthan gum', 'xanthan', 'gomme xanthane', 'xanthan gummi', 'xanthangummi'],
    evidence: [
      ev('identity', 'efsa-e415-2017', 'Xanthan gum is a thickener produced by fermenting sugars with the bacterium Xanthomonas campestris.'),
      ev('function', 'efsa-e415-2017', 'Thickens and stabilises sauces, dressings and gluten-free baked goods.'),
      ev('regulatory', 'efsa-e415-2017', 'EFSA (2017) found no need for a numerical acceptable daily intake and no safety concern for the general population at reported uses.', { agency: 'EFSA' }),
    ],
  },
  {
    id: 'e412-guar-gum', name: 'Guar gum', e: 'E412', category: 'Thickener',
    aliases: ['guar gum', 'guar', 'gomme de guar', 'guarkernmehl'],
    evidence: [
      ev('identity', 'efsa-e412-2017', 'Guar gum is a thickener made from the seeds of the guar plant.'),
      ev('regulatory', 'efsa-e412-2017', 'EFSA (2017) found no need for a numerical acceptable daily intake and no safety concern for the general population at reported uses.', { agency: 'EFSA' }),
    ],
  },
  {
    id: 'e471-mono-diglycerides', name: 'Mono- and diglycerides of fatty acids', e: 'E471', category: 'Emulsifier',
    aliases: ['mono- and diglycerides of fatty acids', 'mono and diglycerides', 'mono- and diglycerides', 'monoglycerides', 'mono- et diglycérides d\'acides gras', 'mono- und diglyceride von speisefettsäuren'],
    evidence: [
      ev('identity', 'efsa-e471-2017', 'Mono- and diglycerides are emulsifiers made from fats and glycerol.'),
      ev('function', 'efsa-e471-2017', 'Used in bread, ice cream, margarine and baked goods to improve texture and shelf life.'),
      ev('regulatory', 'efsa-e471-2017', 'EFSA (2017) found no need for a numerical acceptable daily intake and no safety concern at reported uses.', { agency: 'EFSA' }),
    ],
  },
  {
    id: 'e338-phosphates', name: 'Phosphoric acid and phosphates', e: 'E338', category: 'Acidity regulator',
    aliases: ['phosphoric acid', 'acide phosphorique', 'phosphorsäure', 'e339', 'e340', 'e341', 'e343', 'e450', 'e451', 'e452', 'sodium phosphate', 'disodium phosphate', 'diphosphates', 'triphosphates', 'polyphosphates', 'sodium tripolyphosphate', 'sodium acid pyrophosphate'],
    evidence: [
      ev('identity', 'efsa-e338-2019', 'Phosphoric acid and phosphates (E 338–341, E 343, E 450–452) are phosphorus-containing additives.'),
      ev('function', 'efsa-e338-2019', 'Used as acidifiers (e.g. colas), raising agents, and to retain moisture in processed meat and cheese.'),
      ev('intake', 'efsa-e338-2019', 'EFSA (2019) set a group acceptable daily intake of 40 mg per kg of body weight per day, expressed as phosphorus, covering phosphorus from all sources.', { agency: 'EFSA' }),
    ],
  },
  {
    id: 'palm-oil', name: 'Palm oil / palm fat', e: null, category: 'Fat',
    aliases: ['palm oil', 'palm fat', 'palm kernel oil', 'huile de palme', 'palmöl', 'palmfett', 'vegetable oil (palm)', 'palm olein', 'olio di palma', 'aceite de palma'],
    evidence: [
      ev('identity', 'efsa-mcpd-2016', 'Palm oil is a vegetable fat from the fruit of the oil palm, widely used in processed foods.'),
      ev('research', 'efsa-mcpd-2016', 'EFSA found that process contaminants (glycidyl fatty acid esters and 3-MCPD esters) form when vegetable oils are refined at high temperatures, with the highest levels found in palm oils and fats. Glycidol is considered genotoxic and carcinogenic in animals.',
        { agency: 'EFSA', concern: 'caution', level: 'Established', hazard: 'Levels vary by refining process and EU maximum limits now apply. The hazard is from refining contaminants, not from palm fat itself; product-specific levels are unknown without testing.' }),
    ],
  },
  {
    id: 'sugar', name: 'Sugars (added / free sugars)', e: null, category: 'Sweetener (nutrient)',
    aliases: ['sugar', 'sucre', 'zucker', 'azúcar', 'zucchero', 'cane sugar', 'brown sugar', 'glucose syrup', 'glucose-fructose syrup', 'high fructose corn syrup', 'corn syrup', 'dextrose', 'invert sugar', 'invert sugar syrup', 'fructose', 'sucrose', 'sirop de glucose', 'sirop de glucose-fructose', 'glukosesirup', 'cane sugar syrup'],
    evidence: [
      ev('identity', 'who-sugars-2015', 'Free sugars include sugars added to foods and drinks by manufacturers, cooks or consumers, plus sugars naturally present in honey, syrups and fruit juices.'),
      ev('intake', 'who-sugars-2015', 'WHO strongly recommends reducing free sugars intake to less than 10% of total energy intake, with a further conditional recommendation of below 5%.',
        { agency: 'WHO', hazard: 'Guidance is about total daily intake. Check the nutrition panel to see how much this product contributes.' }),
    ],
  },
  {
    id: 'salt', name: 'Salt (sodium chloride)', e: null, category: 'Seasoning (nutrient)',
    aliases: ['salt', 'sel', 'salz', 'sal', 'sale', 'sea salt', 'sodium chloride', 'iodised salt', 'iodized salt'],
    evidence: [
      ev('identity', 'who-salt', 'Salt is sodium chloride; most dietary sodium comes from salt.'),
      ev('intake', 'who-salt', 'WHO recommends adults consume less than 5 g of salt per day; high sodium intake is linked to raised blood pressure.', { agency: 'WHO', hazard: 'Guidance is about total daily intake from all foods.' }),
    ],
  },
  {
    id: 'brominated-vegetable-oil', name: 'Brominated vegetable oil (BVO)', e: null, category: 'Stabiliser',
    aliases: ['brominated vegetable oil', 'bvo'],
    evidence: [
      ev('identity', 'fda-bvo', 'BVO is vegetable oil modified with bromine, historically used in some citrus soft drinks to keep flavourings evenly mixed.'),
      ev('regulatory', 'fda-bvo', 'The FDA revoked the regulation authorizing BVO in food, effective August 2024, after studies found potential adverse health effects in animals.',
        { agency: 'FDA', concern: 'serious', level: 'Suspected', hazard: 'Based on animal studies at studied doses.' }),
    ],
  },
  {
    id: 'potassium-bromate', name: 'Potassium bromate', e: 'E924', category: 'Flour treatment agent',
    aliases: ['potassium bromate', 'bromated flour', 'e924'],
    evidence: [
      ev('identity', 'iarc-list', 'Potassium bromate is an oxidising agent that has been used to treat flour for bread-making.'),
      ev('regulatory', 'iarc-list', 'IARC classifies potassium bromate as possibly carcinogenic to humans (Group 2B), based on animal studies.',
        { agency: 'IARC', classification: 'Group 2B', concern: 'caution', level: 'Limited', hazard: 'Animal evidence; residues after baking depend on use.' }),
    ],
  },
];

// Product-level factor evidence (used in score breakdowns).
export const factorEvidence = {
  nova4: { source: 'lane-2024', level: 'Limited', statement: 'An umbrella review of meta-analyses (BMJ, 2024) found that higher consumption of ultra-processed foods (NOVA group 4) was associated with a range of adverse health outcomes. These are mainly observational associations, which cannot prove cause and effect.' },
  nutrition: { source: 'uk-fop-2016', level: 'Established', statement: 'Per-100 g "high" thresholds from UK front-of-pack (traffic light) guidance: fat > 17.5 g, saturates > 5 g, sugars > 22.5 g, salt > 1.5 g.' },
};

// Category-level (NOT product-specific) research for the contaminant section.
export const categoryResearch = [
  { contaminant: 'heavy_metals', match: ['chocolate', 'cocoa'], title: 'Cadmium & lead limits for chocolate and cocoa products', source: 'eu-2023-915', level: 'Established',
    statement: 'Cocoa can take up cadmium from soil. The EU sets legal maximum levels for cadmium in chocolate and cocoa products. This describes the product category, not this product.' },
  { contaminant: 'heavy_metals', match: ['rice'], title: 'Inorganic arsenic limits for rice', source: 'eu-2023-915', level: 'Established',
    statement: 'Rice tends to absorb more arsenic than other cereals. The EU sets legal maximum levels for inorganic arsenic in rice and rice products, with stricter levels for foods for infants. This describes the product category, not this product.' },
  { contaminant: 'heavy_metals', match: ['fish', 'seafood', 'tuna', 'swordfish'], title: 'Mercury limits for fish', source: 'eu-2023-915', level: 'Established',
    statement: 'Some fish, especially large predatory species, accumulate mercury. The EU sets legal maximum levels for mercury in fish. This describes the product category, not this product.' },
  { contaminant: 'heavy_metals', match: ['baby-food', 'baby-foods', 'infant', 'baby-milk', 'follow-on'], title: 'Contaminants in foods for babies and young children', source: 'fda-closer-to-zero', level: 'Established',
    statement: 'The FDA "Closer to Zero" programme works to reduce lead, arsenic, cadmium and mercury in foods eaten by babies and young children. This describes the product category, not this product.' },
  { contaminant: 'pesticides', match: ['cereal', 'oat', 'wheat', 'bread', 'pasta', 'legume', 'lentil', 'chickpea', 'beans'], title: 'Glyphosate: hazard classification vs regulatory risk assessment', source: 'iarc-glyphosate-2015', level: 'Limited',
    statement: 'Glyphosate is a widely used herbicide; residues can occur in cereals and legumes. IARC (2015) classified it as "probably carcinogenic" (Group 2A, a hazard classification). This describes the category, not a finding in this product.' },
  { contaminant: 'pesticides', match: ['cereal', 'oat', 'wheat', 'bread', 'pasta', 'legume', 'lentil', 'chickpea', 'beans'], title: 'EFSA 2023 glyphosate peer review', source: 'efsa-glyphosate-2023', level: 'Established',
    statement: 'EFSA\'s 2023 peer review did not identify critical areas of concern for glyphosate in its assessment of risk to humans, while noting some data gaps. Residues in food are regulated by maximum residue levels. This describes the category, not this product.' },
  { contaminant: 'microplastics', match: ['water', 'waters', 'mineral-water', 'spring-water'], title: 'Microplastics in drinking-water', source: 'who-microplastics-2019', level: 'Limited',
    statement: 'WHO (2019) concluded that, based on limited information, microplastics in drinking-water do not appear to pose a health risk at current levels, and called for more research. This describes the category, not this product.' },
];
