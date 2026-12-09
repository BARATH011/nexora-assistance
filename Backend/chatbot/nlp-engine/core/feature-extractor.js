/**
 * TF-IDF Feature Extractor for Multilingual NLP Engine
 * 
 * Generates:
 * - Word unigrams
 * - Word bigrams
 * - Character n-grams (3-5 for Latin, 2-5 for Tamil Unicode)
 * - Semantic anchor features from multilingual lexicons
 * - Sublinear term frequency (1 + ln(tf))
 * - Smooth inverse document frequency (ln((1 + N) / (1 + df)) + 1)
 * - L2-normalization for unit-length feature vectors
 */

const tamilLexicon = require('../dictionaries/tamil-lexicon.json');

class FeatureExtractor {
  constructor(options = {}) {
    this.minDf = options.minDf || 1;
    this.maxFeatures = options.maxFeatures || 3500;
    this.vocabulary = new Map(); // featureString -> featureIndex
    this.idfWeights = [];        // featureIndex -> idfFloat
    this.isFitted = false;
  }

  /**
   * Extract tokens (unigrams, bigrams, char n-grams, semantic anchors) from text.
   * 
   * @param {string} text - Normalized query text
   * @returns {string[]} Array of extracted feature tokens
   */
  extractTokens(text) {
    if (!text || typeof text !== 'string') return [];

    const clean = text.toLowerCase().trim();
    if (!clean) return [];

    const words = clean.split(/\s+/).filter(Boolean);
    const tokens = [];

    // 1. Word unigrams & Character n-grams
    for (const w of words) {
      if (w.startsWith('__entity_')) {
        tokens.push('w:__entity__');
      } else {
        tokens.push(`w:${w}`);
      }

      // Exclude placeholders like __entity_0__ from char n-grams
      if (!w.startsWith('__entity_')) {
        const chars = Array.from(w); // Unicode-safe array of code points
        const len = chars.length;
        const isTamil = /[\u0B80-\u0BFF]/.test(w);
        const startN = isTamil ? 2 : 3;

        for (let n = startN; n <= 5; n++) {
          if (len >= n) {
            for (let i = 0; i <= len - n; i++) {
              tokens.push(`c${n}:${chars.slice(i, i + n).join('')}`);
            }
          }
        }

        // Semantic anchor from Tamil lexicon if word matches root
        if (isTamil) {
          const cleanW = w.replace(/^[.,?!:;'"~`]+|[.,?!:;'"~`]+$/gu, '');
          if (tamilLexicon.words[cleanW]) {
            tokens.push(`sem:${tamilLexicon.words[cleanW]}`);
          }
        }
      }
    }

    // 2. Word bigrams
    for (let i = 0; i < words.length - 1; i++) {
      const w1 = words[i].startsWith('__entity_') ? '__entity__' : words[i];
      const w2 = words[i + 1].startsWith('__entity_') ? '__entity__' : words[i + 1];
      tokens.push(`bi:${w1}_${w2}`);
    }

    // 3. Multi-word phrase anchors from Tamil lexicon
    for (const [phrase, token] of Object.entries(tamilLexicon.phrases)) {
      if (clean.includes(phrase)) {
        tokens.push(`sem:${token}`);
      }
    }

    return tokens;
  }

  /**
   * Fit vocabulary and compute IDF weights from a corpus of texts.
   * 
   * @param {string[]} documents - Array of normalized query texts
   */
  fit(documents) {
    const N = documents.length;
    const docFreq = new Map(); // feature -> count of docs containing it

    for (const doc of documents) {
      const tokens = this.extractTokens(doc);
      const uniqueTokensInDoc = new Set(tokens);
      for (const tok of uniqueTokensInDoc) {
        docFreq.set(tok, (docFreq.get(tok) || 0) + 1);
      }
    }

    // Filter by minDf and sort by frequency
    const candidates = [];
    for (const [feat, df] of docFreq.entries()) {
      if (df >= this.minDf) {
        candidates.push({ feat, df });
      }
    }

    // Sort descending by document frequency
    candidates.sort((a, b) => b.df - a.df);

    // Take top maxFeatures
    const selected = candidates.slice(0, this.maxFeatures);

    this.vocabulary.clear();
    this.idfWeights = new Array(selected.length);

    for (let idx = 0; idx < selected.length; idx++) {
      const { feat, df } = selected[idx];
      this.vocabulary.set(feat, idx);
      // Smooth IDF formula: ln((1 + N) / (1 + df)) + 1
      this.idfWeights[idx] = Math.log((1 + N) / (1 + df)) + 1.0;
    }

    this.isFitted = true;
    return this;
  }

  /**
   * Transform a document into a sparse vector representation: Map(featureIndex -> tfIdfValue)
   * 
   * @param {string} text - Normalized query text
   * @returns {Map<number, number>} Sparse vector
   */
  transformSparse(text) {
    if (!this.isFitted) {
      throw new Error('FeatureExtractor must be fitted before transforming.');
    }

    const tokens = this.extractTokens(text);
    const termFreq = new Map();

    for (const tok of tokens) {
      const idx = this.vocabulary.get(tok);
      if (idx !== undefined) {
        termFreq.set(idx, (termFreq.get(idx) || 0) + 1);
      }
    }

    // Compute sublinear TF-IDF: (1 + ln(tf)) * idf
    let normSq = 0;
    const sparseVec = new Map();

    for (const [idx, tf] of termFreq.entries()) {
      const sublinearTf = 1 + Math.log(tf);
      const tfIdf = sublinearTf * this.idfWeights[idx];
      sparseVec.set(idx, tfIdf);
      normSq += tfIdf * tfIdf;
    }

    // L2-normalize vector
    if (normSq > 0) {
      const norm = Math.sqrt(normSq);
      for (const [idx, val] of sparseVec.entries()) {
        sparseVec.set(idx, val / norm);
      }
    }

    return sparseVec;
  }

  /**
   * Serialize vocabulary and IDF weights into a plain JSON-compatible object.
   */
  toJSON() {
    return {
      minDf: this.minDf,
      maxFeatures: this.maxFeatures,
      vocabulary: Array.from(this.vocabulary.entries()),
      idfWeights: this.idfWeights
    };
  }

  /**
   * Load serialized vocabulary and IDF weights.
   */
  static fromJSON(data) {
    const extractor = new FeatureExtractor({
      minDf: data.minDf,
      maxFeatures: data.maxFeatures
    });
    extractor.vocabulary = new Map(data.vocabulary);
    extractor.idfWeights = data.idfWeights;
    extractor.isFitted = true;
    return extractor;
  }
}

module.exports = {
  FeatureExtractor
};
