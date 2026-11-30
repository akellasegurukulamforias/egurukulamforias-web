import React, { useState, useMemo, useEffect } from 'react';
import { 
  ArrowLeft, 
  Calendar, 
  Tag, 
  Clock, 
  ChevronLeft, 
  ChevronRight, 
  ShieldAlert,
  Loader2,
  BookOpen,
  Download,
  ExternalLink,
  FileText,
  CheckCircle,
  FolderOpen,
  Layers,
  Sparkles,
  Award,
  ChevronDown,
  ChevronUp,
  RefreshCw
} from 'lucide-react';
import Link from '../components/Link';
import { useCMSData } from '../hooks/useCMSData';
import { 
  isSyllabusResource, 
  isPYQResource, 
  extractPYQYear, 
  extractPYQPaperName,
  extractPYQStage,
  extractPYQCategory,
  extractPYQPaperLabel,
  getPYQPaperUrl,
  sortPYQPapers,
  getCachedCMSData,
  isCMSNetworkFetched,
  fetchCMSData,
  fetchResourceDetail,
  LOCAL_STORAGE_KEY
} from '../services/cmsService';
import { sortCurrentAffairsByDate, formatDisplayDate, parseDateToTimestamp } from '../utils/dateUtils';
import { createSlug, getDirectImageUrl, getSecondaryImageUrl } from '../utils/urlUtils';

/**
 * Clean and optimize raw HTML for high-fidelity native editorial typography
 */
function cleanDocHtml(rawHtml) {
  if (!rawHtml || typeof rawHtml !== 'string') return '';

  try {
    let html = rawHtml;

    // 1. Extract inner body content if a complete HTML page is provided
    const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
    if (bodyMatch && bodyMatch[1]) {
      html = bodyMatch[1];
    }

    // 2. Strip <style> and <script> blocks to preserve our master typography
    html = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
    html = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');

    // 3. Remove Google's redirection wrappers
    html = html.replace(/href=["']https:\/\/www\.google\.com\/url\?q=([^&"']+)[^"']*["']/gi, (match, dest) => {
      try {
        return `href="${decodeURIComponent(dest)}" target="_blank" rel="noopener noreferrer"`;
      } catch (e) {
        return `href="${dest}" target="_blank" rel="noopener noreferrer"`;
      }
    });

    // 4. Convert Google Docs title/subtitle paragraphs or centered headers (including text-center classes) into consistent editorial headings
    html = html.replace(/<p[^>]*class=["'][^"']*\b(?:title|subtitle|header|headline)\b[^"']*["'][^>]*>\s*(?:<b>|<strong>)?([\s\S]*?)(?:<\/b>|<\/strong>)?\s*<\/p>/gi, '<h2 class="editorial-heading-divider text-center">$1</h2>');
    html = html.replace(/<p[^>]*(?:text-align:\s*center|align=["']center["']|\btext-center\b)[^>]*>\s*(?:<b>|<strong>)?([\s\S]*?)(?:<\/b>|<\/strong>)?\s*<\/p>/gi, '<h2 class="editorial-heading-divider text-center">$1</h2>');

    // 5. Convert standalone bold/strong heading questions or section labels into styled subheadings with divider lines
    html = html.replace(/<p[^>]*>\s*(?:<b>|<strong>|<span[^>]*font-weight[^>]*>)\s*([^<]{3,140}?(?:\?|:)?)\s*(?:<\/b>|<\/strong>|<\/span>)\s*<\/p>/gi, '<h3 class="editorial-subheading">$1</h3>');

    // 6. Ensure all images are responsive, centered, have shadow, and load with referrerPolicy="no-referrer"
    html = html.replace(/<img\s+([^>]*?)>/gi, (match, attributes) => {
      let cleanAttrs = attributes || '';
      cleanAttrs = cleanAttrs.replace(/\b(width|height)=["'][^"']*["']/gi, '');
      
      if (!/referrerpolicy/i.test(cleanAttrs)) {
        cleanAttrs += ' referrerpolicy="no-referrer"';
      }
      if (!/loading/i.test(cleanAttrs)) {
        cleanAttrs += ' loading="lazy"';
      }

      return `<img ${cleanAttrs} class="max-w-full rounded-2xl shadow-md my-6 mx-auto block object-contain border border-[#D5C3B0]/40" />`;
    });

    // 7. Clean empty paragraph tags
    html = html.replace(/<p[^>]*>\s*(?:&nbsp;|<br\s*\/?>|\s)*<\/p>/gi, '');

    return html;
  } catch (err) {
    console.warn("cleanDocHtml parsing encountered an error in ResourceDetailPage, falling back to safe content:", err);
    return String(rawHtml).replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  }
}

/**
 * Estimate reading time in minutes based on word count
 */
function estimateReadingTime(content) {
  if (!content || typeof content !== 'string') return '3 min read';
  const cleanText = content.replace(/<[^>]*>/g, ' ');
  const words = cleanText.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return `${minutes} min read`;
}

// Convert date string to ISO YYYY-MM-DD
function formatToYMD(dateVal) {
  if (!dateVal) return new Date().toISOString().split('T')[0];
  if (typeof dateVal === 'string') {
    const trimmed = dateVal.trim();
    const dmyMatch = trimmed.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})/);
    if (dmyMatch) {
      return `${dmyMatch[3]}-${String(dmyMatch[2]).padStart(2, '0')}-${String(dmyMatch[1]).padStart(2, '0')}`;
    }
    const ymdMatch = trimmed.match(/^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})/);
    if (ymdMatch) {
      return `${ymdMatch[1]}-${String(ymdMatch[2]).padStart(2, '0')}-${String(ymdMatch[3]).padStart(2, '0')}`;
    }
  }
  const timestamp = parseDateToTimestamp(dateVal);
  if (timestamp > 0) {
    const d = new Date(timestamp);
    return d.toISOString().split('T')[0];
  }
  return new Date().toISOString().split('T')[0];
}

/**
 * Converts Google Drive view/preview links into direct instant-download links:
 * - https://drive.google.com/file/d/FILE_ID/view?usp=sharing -> https://drive.google.com/uc?export=download&id=FILE_ID
 * - https://drive.google.com/open?id=FILE_ID -> https://drive.google.com/uc?export=download&id=FILE_ID
 * - Google Docs -> https://docs.google.com/document/d/DOC_ID/export?format=pdf
 */
function getDirectDownloadUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const cleanUrl = url.replace(/&amp;/g, '&').trim();

  // 1. Google Drive File URLs
  if (/drive\.google\.com/i.test(cleanUrl)) {
    const fileIdMatch = cleanUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/i) ||
                        cleanUrl.match(/[?&]id=([a-zA-Z0-9_-]+)/i) ||
                        cleanUrl.match(/\/d\/([a-zA-Z0-9_-]+)/i);
    if (fileIdMatch && fileIdMatch[1]) {
      return `https://drive.google.com/uc?export=download&id=${fileIdMatch[1]}`;
    }
  }

  // 2. Google Docs Document URLs
  if (/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/i.test(cleanUrl)) {
    const docIdMatch = cleanUrl.match(/\/document\/d\/([a-zA-Z0-9_-]+)/i);
    if (docIdMatch && docIdMatch[1]) {
      return `https://docs.google.com/document/d/${docIdMatch[1]}/export?format=pdf`;
    }
  }

  return cleanUrl;
}

/**
 * Format model answer content with clean structure, subheadings (Approach, Introduction, Body, Conclusion),
 * and clean typography
 */
function formatAnswerContent(rawAnswer) {
  if (!rawAnswer || typeof rawAnswer !== 'string') return '';
  let formatted = rawAnswer.trim();

  // If plain text without HTML tags, convert newlines to paragraphs
  if (!/<[a-z][\s\S]*>/i.test(formatted)) {
    formatted = formatted
      .split(/\n\s*\n/)
      .map(p => `<p>${p.trim()}</p>`)
      .join('');
  }

  // Clean google redirect links
  formatted = formatted.replace(/href=["']https:\/\/www\.google\.com\/url\?q=([^&"']+)[^"']*["']/gi, (match, dest) => {
    try {
      return `href="${decodeURIComponent(dest)}" target="_blank" rel="noopener noreferrer"`;
    } catch (e) {
      return `href="${dest}" target="_blank" rel="noopener noreferrer"`;
    }
  });

  // Strip leading 'Answer:' label if left over
  formatted = formatted.replace(/^\s*(?:<p[^>]*>)?\s*(?:<strong>|<b>)?\s*(?:Answer|Model Answer|Solution|Explanation)\s*:\s*(?:<\/strong>|<\/b>)?(?:\s*<\/p>)?/i, '');

  // Format section headings: Approach, Introduction, Body, Critical Dimension, Key Points, Conclusion, etc.
  formatted = formatted.replace(
    /<p[^>]*>\s*(?:<strong>|<b>|<span[^>]*font-weight[^>]*>)\s*(Approach|Introduction|Body|Critical\s+Dimension|Key\s+Points|Key\s+Arguments|Analysis|Challenges|Way\s+Forward|Conclusion|Dimensions|Critical\s+Analysis)\s*:?\s*(?:<\/strong>|<\/b>|<\/span>)\s*<\/p>/gi,
    '<div class="pyq-answer-section-head font-serif font-bold text-[#6C1D18] text-base sm:text-lg border-b border-[#D5C3B0]/50 pb-1 mt-5 mb-2.5 flex items-center gap-2"><span class="w-2 h-2 rounded-full bg-[#8C3A27]"></span><span>$1:</span></div>'
  );

  // Clean trailing divider dashes and empty spacing divs
  formatted = formatted.replace(/<p[^>]*>\s*(?:---|–—|—)\s*<\/p>/gi, '');
  formatted = formatted.replace(/<div[^>]*style=["'][^"']*height[^"']*["'][^>]*>\s*<\/div>/gi, '');

  return formatted;
}

/**
 * Strips word count and marks badge instructions from question prompt body
 * (e.g. (Answer in 150 words), | 10 Marks, (12.5 Marks), (Answer in 150 words each) :)
 * Ensuring this metadata strictly stays in the top-right badges.
 */
function stripBadgeText(str) {
  if (!str) return '';
  let s = str;
  // 1. Strip (Answer in \d+ words.*?) with optional trailing marks or colon
  s = s.replace(/\(?\s*Answer\s+in\s+\d{2,4}(?:\s*[-–—to]\s*\d{2,4})?\s*words?(?:\s+each)?\s*[\)\:\.\-]*\s*(?:\|\s*\d+(?:\.\d+)?\s*marks?)?/gi, '');
  // 2. Strip generic (Answer in ...)
  s = s.replace(/\(?\s*Answer\s+in\s+[^\)]*?\)?\s*(?::|-|—)?/gi, '');
  // 3. Strip | \d+ Marks or ( \d+ Marks ) or standalone Marks token (supports decimals like 12.5 Marks)
  s = s.replace(/\|\s*\d+(?:\.\d+)?\s*Marks\b/gi, '');
  s = s.replace(/[\(\[]\s*\d+(?:\.\d+)?\s*Marks?\b\s*[\)\]]/gi, '');
  // 4. Strip trailing Answer label if leftover at prompt end
  s = s.replace(/(?:<strong>|<b>)?\s*Answer\s*:\s*(?:<\/strong>|<\/b>)?\s*$/i, '');
  // 5. Strip trailing | or : or - at end of block
  s = s.replace(/[\s\|:\-–—]+$/, '');
  return s;
}

/**
 * Universal Subquestion Marker Removal Helper:
 * Strips the recognized structural subquestion marker from the beginning of prompt text.
 * E.g., for subLetter 'a', strips leading '(a)', 'a)', '(a).', 'a.', 'Q1 (a)', etc.
 * Preserves quotes (", “, «) and substantive question prose.
 */
function stripLeadingSubMarker(text, subLetter) {
  if (!text || !subLetter) return text;
  let s = text.trim();

  // 1. Strip leading Q prefix if still present: e.g. "Q1.", "Q1 (a).", "Q1:"
  s = s.replace(/^Q\s*\d+[\.\:\)]?\s*/i, '').trim();

  // 2. Strip leading punctuation / colon / dash that might precede the marker (e.g. ": (a)")
  s = s.replace(/^[\s:\-–—\.]+/g, '').trim();

  // 3. Strip leading structural marker matching subLetter:
  const escaped = subLetter.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const markerRegex = new RegExp(`^(?:\\(${escaped}\\)|${escaped}\\)|(?<![a-zA-Z0-9])${escaped}\\.)\\s*[\\.:\\-–—]?\\s*`, 'i');
  s = s.replace(markerRegex, '').trim();

  // 4. Fallback for any standard structural paren marker matching subLetter
  s = s.replace(new RegExp(`^\\(${escaped}\\)\\.?\\s*`, 'i'), '').trim();

  // 5. Strip any leftover punctuation after marker removal (e.g. dot or colon before quote or word)
  s = s.replace(/^[\s:\-–—\.]+(?=["“«A-Za-z0-9])/, '').trim();

  return s;
}

/**
 * Formats question prompt text:
 * - Standard questions render as a single continuous paragraph with standard line height:
 *   <p class="font-sans text-stone-800 text-[17px] md:text-lg leading-relaxed font-normal">{promptText}</p>
 * - Questions with explicit sub-points ((a), (b), (i), (ii), 1., 2.) segregate intro, indented clauses, and conclusion.
 */
function cleanAndFormatPrompt(rawPrompt, options = {}) {
  if (!rawPrompt || typeof rawPrompt !== 'string') return { promptHtml: '', text: '', hasClauses: false };

  const { isSubQuestionBOrC = false, parentIntro = '', isCaseStudy: forcedCaseStudy = false, subLetter = null } = options;

  let cleaned = rawPrompt;

  // 1. Cut off footer boilerplate / CTA / download notices
  const footerCtaRegex = /(?:👉|📌|\b(?:Click\s+(?:the\s+)?(?:link\s+)?(?:below|here)|Download\s+(?:the\s+)?(?:complete\s+)?(?:Question\s+Paper|PDF)|General\s+Studies\s*[-–—]?\s*Paper|GS\s*[-–—]?\s*Paper)\b|<a\s+[^>]*href)/i;
  const ctaMatch = cleaned.search(footerCtaRegex);
  if (ctaMatch !== -1) {
    cleaned = cleaned.substring(0, ctaMatch);
  }

  // 2. Remove embedded section header line
  cleaned = cleaned.replace(/(?:<(?:p|div|h\d)[^>]*>|^)\s*(?:<strong>|<b>|<span[^>]*>)?\s*SECTION\s*[-–—:]?\s*[A-Z][^<]*(?:<\/strong>|<\/b>|<\/span>)?(?:\s*<\/(?:p|div|h\d)>|$)\s*/gi, '');

  // 3. Remove leading question identifier prefix from start of prompt
  let isCaseStudy = forcedCaseStudy;
  cleaned = cleaned.replace(/<(?:p|div|li)[^>]*>\s*(?:<strong>|<b>|<span[^>]*>)?\s*Q\s*(\d+)(?:(?:\s*\.|\.)?\s*\(([a-zA-Z])\)|[\.:\)])\s*[\.:\)]?\s*(?:Case\s+Study\s*:?\s*)?/i, (match) => {
    if (/case\s+study/i.test(match)) {
      isCaseStudy = true;
    }
    return '';
  });

  // 4. Strip leaking badge text
  cleaned = stripBadgeText(cleaned);
  cleaned = cleaned.replace(/<div[^>]*style=["'][^"']*height[^"']*["'][^>]*>\s*<\/div>/gi, '');
  cleaned = cleaned.replace(/<p[^>]*>\s*(?:&nbsp;|<br\s*\/?>|\s)*<\/p>/gi, '');

  // Clean plain text into single continuous string without artificial line-break splits
  let plainTextFull = cleaned
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([\.\?\,!])/g, '$1')
    .replace(/(?:Answer\s*:?\s*|SECTION\s*[-–—:]?\s*[A-Z][^\n]*)$/gi, '')
    .replace(/[\s\-_•|~:]+$/, '')
    .trim();

  // If this is sub-question (b) or (c), make sure any leftover parent intro is stripped
  if (isSubQuestionBOrC && parentIntro) {
    plainTextFull = plainTextFull.replace(parentIntro, '').trim();
    plainTextFull = plainTextFull.replace(/^[\s:\.\-]+/, '').trim();
  }

  // If this question card is an identified subquestion (e.g. Q1 (a)), strip its structural marker from prompt
  if (subLetter) {
    plainTextFull = stripLeadingSubMarker(plainTextFull, subLetter);
  }

  // 5. Intelligent Sub-Clause / Sub-Point Segregation
  const clausePattern = /(?:^|\s)(?:\(([a-dA-D]|\d+|[ivxIVX]{1,5})\)|(?<![a-zA-Z0-9])([a-dA-D]|\d+|[ivxIVX]{1,5})\)|(?<![a-zA-Z0-9])([1-9])\.)\s+/g;
  const matches = [...plainTextFull.matchAll(clausePattern)];

  let isSubPointList = false;
  if (matches.length >= 2) {
    const m1 = (matches[0][1] || matches[0][2] || matches[0][3] || '').toLowerCase();
    const m2 = (matches[1][1] || matches[1][2] || matches[1][3] || '').toLowerCase();
    if ((m1 === 'a' && m2 === 'b') || (m1 === '1' && m2 === '2') || (m1 === 'i' && m2 === 'ii')) {
      isSubPointList = true;
    }
  }

  if (isSubPointList) {
    const firstIdx = matches[0].index;
    const introText = plainTextFull.substring(0, firstIdx).trim();
    const clauses = [];
    let concludingText = '';

    for (let i = 0; i < matches.length; i++) {
      const start = matches[i].index;
      const end = (i + 1 < matches.length) ? matches[i + 1].index : plainTextFull.length;
      let clauseContent = plainTextFull.substring(start, end).trim();

      if (i === matches.length - 1) {
        const qSentenceMatch = clauseContent.match(/(?:\.|\!|\?)\s+([A-Z][^\.\!\?]*?(?:\?|discuss|explain|examine|elucidate|comment|evaluate|which|how|what)[^<]*)$/i);
        if (qSentenceMatch) {
          const splitIdx = clauseContent.lastIndexOf(qSentenceMatch[1]);
          concludingText = clauseContent.substring(splitIdx).trim();
          clauseContent = clauseContent.substring(0, splitIdx).trim();
        }
      }
      clauses.push(clauseContent);
    }

    const htmlParts = [];
    if (isCaseStudy) {
      htmlParts.push('<p class="font-bold text-[#6C1D18] mb-1 flex items-center gap-2"><span class="w-2 h-2 rounded-full bg-[#8C3A27]"></span><span>Case Study Scenario:</span></p>');
    }
    if (introText) {
      htmlParts.push(`<p class="font-sans text-stone-800 text-[17px] md:text-lg leading-relaxed font-normal mb-2">${introText}</p>`);
    }
    clauses.forEach(cl => {
      htmlParts.push(`<div class="pl-4 py-0.5 text-stone-800 font-sans text-[17px] md:text-lg leading-relaxed">${cl}</div>`);
    });
    if (concludingText) {
      htmlParts.push(`<p class="font-sans text-stone-800 text-[17px] md:text-lg leading-relaxed font-normal mt-2">${concludingText}</p>`);
    }

    return {
      promptHtml: htmlParts.join('\n'),
      text: plainTextFull,
      hasClauses: true
    };
  }

  // STANDARD QUESTION: Single continuous paragraph with standard line height
  let html = '';
  if (isCaseStudy) {
    html = `<p class="font-bold text-[#6C1D18] mb-1 flex items-center gap-2"><span class="w-2 h-2 rounded-full bg-[#8C3A27]"></span><span>Case Study Scenario:</span></p>\n`;
  }
  html += `<p class="font-sans text-stone-800 text-[17px] md:text-lg leading-relaxed font-normal">${plainTextFull}</p>`;

  return {
    promptHtml: html,
    text: plainTextFull,
    hasClauses: false
  };
}

/**
 * Robust parser for UPSC Previous Year Question Papers
 * Extracts structured questions, mark limits, word limits, model answers, and original PDF download links.
 * Accommodates GS Papers 1-4 & Essay Papers (Section dividers, word counts, marks, sub-questions, and Case Studies).
 */
// Essay paper parser supporting Section A (Topics 1-4) and Section B (Topics 5-8)
function parseEssayPaper(rawHtml, downloadLink) {
  const topicRegex = /(?:<p[^>]*>|^)\s*(?:<strong>|<b>)?\s*([1-8])\.\s+([^<]+)/gi;
  const matches = [...rawHtml.matchAll(topicRegex)];

  const questions = matches.map((m, idx) => {
    const topicNum = parseInt(m[1], 10);
    const topicText = m[2].replace(/<[^>]*>/g, '').trim();

    return {
      qNum: topicNum,
      subLetter: null,
      displayNum: `Topic ${topicNum}`,
      idKey: `${topicNum}`,
      sectionHeader: topicNum === 1 ? 'SECTION - A' : (topicNum === 5 ? 'SECTION - B' : null),
      sectionInstructions: topicNum === 1 ? 'Write one essay from Section A in about 1000-1200 words' : (topicNum === 5 ? 'Write one essay from Section B in about 1000-1200 words' : null),
      index: idx + 1,
      text: `${topicNum}. ${topicText}`,
      promptHtml: `<p class="font-sans text-stone-800 text-[17px] md:text-lg leading-relaxed font-normal">${topicText}</p>`,
      modelAnswer: null,
      marks: '125',
      words: '1000-1200'
    };
  });

  return { questions, downloadLink };
}

// Section extraction helper
function extractSection(textBlock) {
  if (!textBlock) return null;
  const sectionHeaderRegex = /(?:<(?:p|div|h\d)[^>]*>|^)\s*(?:<strong>|<b>|<span[^>]*>)?\s*(SECTION\s*[-–—:]?\s*[A-Z](?:\s*[-–—:]\s*[^<\n]+)?)\s*(?:<\/strong>|<\/b>|<\/span>)?(?:\s*<\/(?:p|div|h\d)>|$)/im;
  const sMatch = textBlock.match(sectionHeaderRegex);
  if (!sMatch) return null;
  const header = sMatch[1].trim();
  const withoutHeader = textBlock.replace(sMatch[0], '');
  const cleanInstructions = withoutHeader
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/[\s\-_•|~]+$/, '')
    .trim();
  return {
    sectionHeader: header,
    sectionInstructions: cleanInstructions.length > 5 ? cleanInstructions : null
  };
}

// Helper to split chunk into prompt and answer
function splitPromptAndAnswer(chunkText) {
  const answerDelimiterRegex = /(?:<(?:p|div)[^>]*>\s*(?:<strong>|<b>|<span[^>]*>)?\s*(?:Model\s+Answer|Answer|Solution|Explanation|Approach|Synopsis)\s*(?::|-|—)?\s*(?:<\/strong>|<\/b>|<\/span>)?\s*<\/(?:p|div)>|<blockquote[^>]*>)/i;
  const ansMatch = chunkText.match(answerDelimiterRegex);
  let promptPart = chunkText;
  let answerPart = null;
  if (ansMatch) {
    promptPart = chunkText.substring(0, ansMatch.index);
    answerPart = chunkText.substring(ansMatch.index + ansMatch[0].length);
    if (/blockquote/i.test(ansMatch[0])) {
      answerPart = answerPart.replace(/<\/blockquote>/i, '');
    }
  }
  return { promptPart, answerPart };
}

/**
 * Universal Parser for UPSC Previous Year Question Papers
 * Robustly parses GS Papers 1-4 & Essay Papers without fragile delimiter dependencies.
 * Accommodates independent quotation subquestions, sibling questions sharing numbers,
 * case studies with sub-tasks, and internal clause segregation.
 */
function parsePYQQuestions(rawHtml) {
  if (!rawHtml || typeof rawHtml !== 'string') return { questions: [], downloadLink: null };

  // 1. Extract PDF download link if present
  let downloadLink = null;
  const linkMatch = rawHtml.match(/href=["']([^"']*(?:drive\.google|pdf|\/d\/)[^"']*)["']/i);
  if (linkMatch) {
    downloadLink = linkMatch[1];
  }

  // 2. Detect Essay papers with Section A / B topic numbers (1. to 8.)
  const isEssayPaper = /SECTION\s*[-–—:]?\s*[AB]/i.test(rawHtml) && 
                       !/Q\s*\d+/i.test(rawHtml) && 
                       /(?:<p[^>]*>|^)\s*(?:<strong>|<b>)?\s*[1-8]\.\s+/i.test(rawHtml);

  if (isEssayPaper) {
    return parseEssayPaper(rawHtml, downloadLink);
  }

  // 3. Question chunking with delimiter & structural anchor awareness
  const hrDelimiterRegex = /(?:<p[^>]*>\s*(?:---|–—|—|\*\*\*|___)\s*<\/p>|<hr[^>]*>)/i;
  const initialChunks = rawHtml.split(hrDelimiterRegex).map(c => c.trim()).filter(c => c.length > 10);

  // Split any chunk that contains subsequent Q anchor
  const hrChunks = [];
  const subQRegex = /(?:<(?:p|div|h\d)[^>]*>)\s*(?:<strong>|<b>|<span[^>]*>)?\s*(?:SECTION\s*[-–—:]?\s*[A-Z][^<]*\s*(?:<\/strong>|<\/b>|<\/span>)?\s*<\/(?:p|div|h\d)>\s*)?Q\s*(\d+)(?:(?:\s*\.|\.)?\s*\(([a-zA-Z])\)|[\.:\)])/gi;

  for (const chunk of initialChunks) {
    const allMatches = [...chunk.matchAll(subQRegex)];
    let lastIdx = 0;
    if (allMatches.length > 0) {
      for (const m of allMatches) {
        if (m.index > 40) {
          const piece1 = chunk.substring(lastIdx, m.index).trim();
          if (piece1.length > 10) hrChunks.push(piece1);
          lastIdx = m.index;
        }
      }
    }
    const remainder = chunk.substring(lastIdx).trim();
    if (remainder.length > 10) hrChunks.push(remainder);
  }

  const qHeaderRegex = /(?:<p[^>]*>|<div[^>]*>|<li[^>]*>|^)\s*(?:<strong>|<b>|<span[^>]*>)?\s*Q\s*(\d+)(?:(?:\s*\.|\.)?\s*\(([a-zA-Z])\)|[\.:\)])\s*[\.:\)]?/im;

  const rawQuestionItems = [];
  let pendingSection = null;
  let lastQNum = null;

  for (let i = 0; i < hrChunks.length; i++) {
    const chunk = hrChunks[i];
    const match = chunk.match(qHeaderRegex);

    if (match) {
      const qIndex = match.index || 0;
      const preQuestionBlock = chunk.substring(0, qIndex);
      const embeddedSection = extractSection(preQuestionBlock);
      const sectionToUse = embeddedSection || pendingSection;
      pendingSection = null;

      const qNum = parseInt(match[1], 10);
      let initialSubLetter = match[2] ? match[2].toLowerCase() : null;
      lastQNum = qNum;

      const chunkBody = chunk.substring(qIndex);
      const cleanBodyText = chunkBody.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

      // Check if chunk is a legacy delimited question starting with (a) followed by (b) in next chunk
      let legacyParentIntro = null;
      if (!initialSubLetter) {
        const hasWordsEach = /\b(?:words|marks)\s+each\b/i.test(cleanBodyText) || /\b(?:what|mean)\s+to\s+you\b/i.test(cleanBodyText);
        const nextClean = (i + 1 < hrChunks.length) ? hrChunks[i + 1].replace(/<[^>]*>/g, ' ').trim() : '';
        const nextChunkIsB = /^\(b\)[\.\:\)]?/i.test(nextClean);
        const sm = chunkBody.match(/(?:<p[^>]*>|<div[^>]*>|<br\s*\/?>|^|\s)\s*(?:<strong>|<b>|<span[^>]*>)?\s*\(([a-dA-D])\)[\.\:\)]?/i);
        if (sm && sm[1].toLowerCase() === 'a' && (hasWordsEach || nextChunkIsB)) {
          initialSubLetter = 'a';
          // Extract lead-in parent context before (a)
          const introPart = chunkBody.substring(0, sm.index).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
          const cleanIntro = introPart.replace(/^Q\s*\d+[\.\:\)]?\s*/i, '').replace(/\(?\s*Answer\s+in[^\)]*each[^\)]*\)?\s*:?/gi, '').trim();
          if (cleanIntro.length > 5) {
            legacyParentIntro = cleanIntro;
          }
        }
      }

      // Check if chunk contains multiple subparts that should be independent questions (e.g. (a), (b), (c))
      const subpartPattern = /(?:^|\n|<p[^>]*>|<div[^>]*>|<br\s*\/?>|\.\s+)\s*(?:<strong>|<b>|<span[^>]*>)?\s*(?:Q\s*\d+[\.\s]*)?\(([a-dA-D])\)[\.\:\)]?\s*(?:<\/strong>|<\/b>|<\/span>)?/gi;
      const subMatches = [...chunkBody.matchAll(subpartPattern)];

      const isCaseStudy = /case\s+study/i.test(chunkBody) || (qNum >= 7 && cleanBodyText.length > 350 && !/quotations?/i.test(cleanBodyText));

      // Determine if these subparts are independent questions
      let isIndependentSubparts = false;
      if (subMatches.length >= 2 && !isCaseStudy) {
        const marksCount = (cleanBodyText.match(/(\d+(?:\.\d+)?)\s*Marks/gi) || []).length;
        const hasWordsEach = /(?:words|marks)\s+each/i.test(cleanBodyText);
        const hasSiblingQ = /^Q\s*\d+[\.\s]*\([a-zA-Z]\)/i.test(cleanBodyText);

        if (marksCount >= 2 || hasWordsEach || hasSiblingQ) {
          isIndependentSubparts = true;
        }
      }

      if (isIndependentSubparts) {
        // Split chunk into independent subquestions!
        const introEndIdx = subMatches[0].index;
        let parentIntroText = chunkBody.substring(0, introEndIdx).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        parentIntroText = parentIntroText.replace(/^Q\s*\d+[\.\:\)]?\s*/i, '').trim();
        parentIntroText = parentIntroText.replace(/\(?\s*Answer\s+in[^\)]*each[^\)]*\)?\s*:?/gi, '').trim();

        for (let sIdx = 0; sIdx < subMatches.length; sIdx++) {
          const startIdx = subMatches[sIdx].index;
          const endIdx = (sIdx + 1 < subMatches.length) ? subMatches[sIdx + 1].index : chunkBody.length;
          const subChunkSlice = chunkBody.substring(startIdx, endIdx);
          const subLetter = subMatches[sIdx][1].toLowerCase();

          rawQuestionItems.push({
            qNum,
            subLetter,
            sectionHeader: sIdx === 0 ? (sectionToUse ? sectionToUse.sectionHeader : null) : null,
            sectionInstructions: sIdx === 0 ? (sectionToUse ? sectionToUse.sectionInstructions : null) : null,
            rawChunk: subChunkSlice,
            parentIntro: parentIntroText.length > 5 ? parentIntroText : null,
            isIndependentSub: true,
            isSubPartFirst: sIdx === 0
          });
        }
      } else if (legacyParentIntro && initialSubLetter === 'a') {
        // Legacy delimited Q(a) chunk with parent intro
        rawQuestionItems.push({
          qNum,
          subLetter: 'a',
          sectionHeader: sectionToUse ? sectionToUse.sectionHeader : null,
          sectionInstructions: sectionToUse ? sectionToUse.sectionInstructions : null,
          rawChunk: chunkBody,
          parentIntro: legacyParentIntro,
          isIndependentSub: true,
          isSubPartFirst: true
        });
      } else {
        // Single question card (Pattern A, Pattern D, or Case Study Pattern E1)
        rawQuestionItems.push({
          qNum,
          subLetter: initialSubLetter,
          sectionHeader: sectionToUse ? sectionToUse.sectionHeader : null,
          sectionInstructions: sectionToUse ? sectionToUse.sectionInstructions : null,
          rawChunk: chunkBody,
          parentIntro: null,
          isIndependentSub: false,
          isSubPartFirst: false
        });
      }
    } else {
      // Chunk without Q header: check if it's sub-question (b) or (c) from legacy delimited docs
      const subLetterMatch = chunk.match(/(?:<p[^>]*>|<div[^>]*>|^)\s*(?:<strong>|<b>|<span[^>]*>)?\s*\(([a-zA-Z])\)[\.\:\)]?/i);
      if (subLetterMatch && lastQNum) {
        const subLetter = subLetterMatch[1].toLowerCase();
        rawQuestionItems.push({
          qNum: lastQNum,
          subLetter,
          sectionHeader: pendingSection ? pendingSection.sectionHeader : null,
          sectionInstructions: null,
          rawChunk: chunk,
          parentIntro: null,
          isIndependentSub: true,
          isSubPartFirst: false
        });
        pendingSection = null;
      } else {
        const sec = extractSection(chunk);
        if (sec) {
          pendingSection = sec;
        } else if (!downloadLink) {
          const dlMatch = chunk.match(/href=["']([^"']*(?:drive\.google|pdf|\/d\/)[^"']*)["']/i);
          if (dlMatch) downloadLink = dlMatch[1];
        }
      }
    }
  }

  // Parse each item into question object
  const parseItem = (item, index) => {
    const { qNum, subLetter, sectionHeader, sectionInstructions, rawChunk, parentIntro, isIndependentSub, isSubPartFirst } = item;
    const displayNum = subLetter ? `Q${qNum} (${subLetter})` : `Q${qNum}`;
    const idKey = subLetter ? `${qNum}${subLetter}` : `${qNum}`;

    // Extract word limit
    let words = null;
    const subWordsMatch = rawChunk.match(/\(?\s*Answer\s+in\s+(\d{2,4}(?:\s*[-–—to]\s*\d{2,4})?)\s*words?(?:\s+each)?\)?/i);
    if (subWordsMatch) {
      words = subWordsMatch[1].replace(/\s+/g, '');
    } else {
      const wordsMatch = rawChunk.match(/\(?\s*(?:Answer in\s+)?(\d{2,4}(?:\s*[-–—to]\s*\d{2,4})?)\s*words?\)?/i);
      if (wordsMatch) words = wordsMatch[1].replace(/\s+/g, '');
    }

    // Extract marks
    let marks = null;
    const subMarksMatch = rawChunk.match(/(?:[\(\[]\s*(\d{1,3}(?:\.\d+)?)\s*marks?\b[\)\]])/i);
    const overallMarksMatch = rawChunk.match(/(?:\||\bAnswer\s+in[^\)]*\)\s*\|?)\s*(\d{1,3}(?:\.\d+)?)\s*Marks\b/i);
    const marksMatch = rawChunk.match(/\b(\d{1,3}(?:\.\d+)?)\s*Marks\b/i);

    if (subMarksMatch) {
      marks = subMarksMatch[1];
    } else if (overallMarksMatch) {
      marks = overallMarksMatch[1];
    } else if (marksMatch) {
      marks = marksMatch[1];
    } else {
      marks = qNum <= 10 ? '10' : '15';
    }

    // Normalization for independent subparts
    if (isIndependentSub) {
      if (words === '450' || words === '300') {
        words = '150';
      }
      if (marks === '30') {
        marks = '10';
      }
    }

    if (!words) {
      words = marks === '10' ? '150' : (marks === '15' ? '250' : (marks === '20' ? '250' : (marks === '25' ? '250' : '150')));
    }

    const { promptPart, answerPart } = splitPromptAndAnswer(rawChunk);

    let promptResult;
    if (isIndependentSub && parentIntro && isSubPartFirst) {
      // First quotation card: show parent intro then quotation WITHOUT leaking (a) marker
      let cText = promptPart
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/\(?\s*Answer\s+in[^\)]*\)?/gi, '')
        .replace(/\|\s*\d+(?:\.\d+)?\s*Marks\b/gi, '')
        .replace(/[\(\[]\s*\d+(?:\.\d+)?\s*Marks?\b\s*[\)\]]/gi, '')
        .replace(/(?:Answer\s*:?\s*|SECTION\s*[-–—:]?\s*[A-Z][^\n]*)$/gi, '')
        .trim();

      cText = cText.replace(/^Q\s*\d+[\.\:\)]?\s*/i, '').trim();
      if (parentIntro) cText = cText.replace(parentIntro, '').trim();
      cText = stripLeadingSubMarker(cText, subLetter);

      const fullPromptText = `${parentIntro} ${cText}`;
      const html = `<p class="font-sans text-stone-800 text-[17px] md:text-lg leading-relaxed font-normal mb-2">${parentIntro}</p>\n<p class="font-sans text-stone-800 text-[17px] md:text-lg leading-relaxed font-normal">${cText}</p>`;
      promptResult = {
        text: fullPromptText,
        promptHtml: html,
        hasClauses: true
      };
    } else if (isIndependentSub) {
      // Subsequent quotation card or sibling card: clean prompt without repeating parent intro AND without leaking sub-marker
      let cText = promptPart
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/\(?\s*Answer\s+in[^\)]*\)?/gi, '')
        .replace(/\|\s*\d+(?:\.\d+)?\s*Marks\b/gi, '')
        .replace(/[\(\[]\s*\d+(?:\.\d+)?\s*Marks?\b\s*[\)\]]/gi, '')
        .replace(/(?:Answer\s*:?\s*|SECTION\s*[-–—:]?\s*[A-Z][^\n]*)$/gi, '')
        .trim();

      if (parentIntro) cText = cText.replace(parentIntro, '').trim();
      cText = cText.replace(/^Q\s*\d+[\.\:\)]?\s*/i, '').trim();
      cText = stripLeadingSubMarker(cText, subLetter);

      const fullPromptText = cText;
      promptResult = {
        text: fullPromptText,
        promptHtml: `<p class="font-sans text-stone-800 text-[17px] md:text-lg leading-relaxed font-normal">${fullPromptText}</p>`,
        hasClauses: false
      };
    } else {
      promptResult = cleanAndFormatPrompt(promptPart, { subLetter });
    }

    let modelAnswer = null;
    if (answerPart) {
      const footerCtaRegex = /(?:👉|📌|\b(?:Click\s+(?:the\s+)?(?:link\s+)?(?:below|here)|Download\s+(?:the\s+)?(?:complete\s+)?(?:Question\s+Paper|PDF)|General\s+Studies\s*[-–—]?\s*Paper|GS\s*[-–—]?\s*Paper)\b|<a\s+[^>]*href)/i;
      let cleanAns = answerPart;
      const ctaMatch = cleanAns.search(footerCtaRegex);
      if (ctaMatch !== -1) {
        cleanAns = cleanAns.substring(0, ctaMatch);
      }
      const cleanAnswerText = cleanAns
        .replace(/<[^>]*>/g, '')
        .replace(/[\s\n\r\-•_]/g, '')
        .trim();
      const isPlaceholder = /^(?:comingsoon|tbd|tobereleased|tobeupdated|na|n\/a|modelanswerawaited|modelanswerwillbeupdatedsoon)$/i.test(cleanAnswerText);
      if (cleanAnswerText.length > 30 && !isPlaceholder) {
        modelAnswer = formatAnswerContent(cleanAns);
      }
    }

    return {
      qNum,
      subLetter,
      displayNum,
      idKey,
      sectionHeader,
      sectionInstructions,
      index: index + 1,
      text: promptResult.text,
      promptHtml: promptResult.promptHtml,
      modelAnswer,
      marks,
      words
    };
  };

  const parsed = rawQuestionItems.map(parseItem);
  return { questions: parsed, downloadLink };
}

/**
 * Safely decode URI components without throwing URIError on malformed sequences
 */
function safeDecode(val) {
  if (!val || typeof val !== 'string') return '';
  try {
    return decodeURIComponent(val);
  } catch (e) {
    try {
      return unescape(val);
    } catch (err) {
      return val;
    }
  }
}

/**
 * Helper to check active status
 */
const isItemActive = (obj) => {
  if (!obj || typeof obj !== 'object') return false;
  if (obj.Active === false || obj.active === false || obj.Is_Active === false || obj.is_active === false) return false;
  if (obj.Status && String(obj.Status).toLowerCase() === 'inactive') return false;
  if (obj.status && String(obj.status).toLowerCase() === 'inactive') return false;
  return true;
};

// Helper to normalize string keys by stripping non-alphanumeric characters
const normalizeKey = (str) => String(str || '').toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Canonical slug normalizer utilizing application's authoritative createSlug()
 */
function normalizeSlug(value) {
  if (!value || typeof value !== 'string') return '';
  const decoded = safeDecode(value).trim();
  return createSlug(decoded)
    .replace(/^-+|-+$/g, '')
    .replace(/-+/g, '-');
}

/**
 * Resilient, authoritative resource matcher by canonical normalized slug, ID, or title
 */
function matchResourceInList(resources, targetSlug) {
  if (!Array.isArray(resources) || resources.length === 0 || !targetSlug) return null;
  const normalizedTarget = normalizeSlug(targetSlug);
  if (!normalizedTarget) return null;
  const alphaTarget = normalizedTarget.replace(/[^a-z0-9]/g, '');

  for (const res of resources) {
    if (!res || typeof res !== 'object') continue;
    if (!isItemActive(res)) continue;

    const resSlug = res.Slug ?? res.slug;
    const resId = res.id ?? res.Id ?? res.docId ?? res.Doc_ID ?? res.ID;
    const resTitle = res.Title ?? res.title;

    // 1. Exact normalized slug match (Highest Priority)
    if (resSlug) {
      const normSlug = normalizeSlug(resSlug);
      if (normSlug === normalizedTarget) {
        return res;
      }
      // Alphanumeric bridge for hyphen/apostrophe variation
      if (alphaTarget && normSlug.replace(/[^a-z0-9]/g, '') === alphaTarget) {
        return res;
      }
    }

    // 2. ID match (if direct URL uses ID)
    if (resId != null) {
      const strId = String(resId).trim().toLowerCase();
      if (strId === normalizedTarget || strId === String(targetSlug).trim().toLowerCase()) {
        return res;
      }
    }

    // 3. Title fallback match (if resource lacks slug or URL was generated from Title)
    if (resTitle) {
      const normTitle = normalizeSlug(resTitle);
      if (normTitle === normalizedTarget) {
        return res;
      }
      if (alphaTarget && normTitle.replace(/[^a-z0-9]/g, '') === alphaTarget) {
        return res;
      }
    }
  }

  return null;
}

/**
 * Safe sessionStorage / localStorage cached resource reader (reads official egk_cms_data_v7 cache first)
 */
function getCachedResources() {
  if (typeof window === 'undefined') return [];
  // 1. Direct official CMS Cache from cmsService (0ms synchronous read of localStorage 'egk_cms_data_v7')
  try {
    const cmsData = getCachedCMSData();
    if (cmsData && typeof cmsData === 'object' && Array.isArray(cmsData.resources) && cmsData.resources.length > 0) {
      return cmsData.resources.filter(isItemActive);
    }
  } catch (e) {}

  // 2. Direct read of LOCAL_STORAGE_KEY or 'egk_cms_data_v7'
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY) || localStorage.getItem('egk_cms_data_v7');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.resources)) return parsed.resources.filter(isItemActive);
      if (Array.isArray(parsed)) return parsed.filter(isItemActive);
    }
  } catch (e) {}

  // 3. Fallbacks to session/local storage
  try {
    const sessionData = sessionStorage.getItem('cms_data') || sessionStorage.getItem('resources_cache') || sessionStorage.getItem('cms_resources');
    if (sessionData) {
      const parsed = JSON.parse(sessionData);
      if (Array.isArray(parsed)) return parsed.filter(isItemActive);
      if (Array.isArray(parsed?.resources)) return parsed.resources.filter(isItemActive);
    }
  } catch (e) {}
  try {
    const localData = localStorage.getItem('cms_data') || localStorage.getItem('resources_cache') || localStorage.getItem('cms_resources');
    if (localData) {
      const parsed = JSON.parse(localData);
      if (Array.isArray(parsed)) return parsed.filter(isItemActive);
      if (Array.isArray(parsed?.resources)) return parsed.resources.filter(isItemActive);
    }
  } catch (e) {}
  return [];
}

/**
 * Synchronous resolution of resource from props, router navigation state, window memory, or session/local storage
 */
function getImmediateResource({ slug, propResource, initialResource, item }) {
  const rawSlug = slug || '';

  // 1. Direct props
  const directProp = propResource || initialResource || item;
  if (directProp && typeof directProp === 'object') {
    if (!rawSlug || matchResourceInList([directProp], rawSlug)) {
      return directProp;
    }
  }

  // 2. Direct official CMS Cache from LocalStorage ('egk_cms_data_v7') for 0ms instant load
  const storedResources = getCachedResources();
  if (storedResources.length > 0) {
    const foundStored = matchResourceInList(storedResources, rawSlug);
    if (foundStored) return foundStored;
  }

  // 3. Navigation / router history state
  if (typeof window !== 'undefined') {
    const historyArt = 
      window.history?.state?.usr?.resource || 
      window.history?.state?.resource || 
      window.history?.state?.usr?.article || 
      window.history?.state?.article || 
      window.history?.state?.usr?.item || 
      window.history?.state?.item;
    if (historyArt && typeof historyArt === 'object') {
      if (!rawSlug || matchResourceInList([historyArt], rawSlug)) {
        return historyArt;
      }
    }
  }

  // 4. Window global memory cache
  if (typeof window !== 'undefined') {
    const memList = [
      ...(Array.isArray(window.__RESOURCES_CACHE__) ? window.__RESOURCES_CACHE__ : []),
      ...(Array.isArray(window.CMS_DATA?.resources) ? window.CMS_DATA.resources : []),
      ...(Array.isArray(window.__CMS_DATA__?.resources) ? window.__CMS_DATA__.resources : [])
    ];
    if (memList.length > 0) {
      const foundMem = matchResourceInList(memList, rawSlug);
      if (foundMem) return foundMem;
    }
  }

  return null;
}

function hasFullContent(item) {
  if (!item || typeof item !== 'object') return false;
  const content = 
    item.Full_Content || 
    item.full_content || 
    item.Article_HTML || 
    item.article_html || 
    item.HTML_Content || 
    item.html_content || 
    item.Content_HTML || 
    item.content_html || 
    item.HTML || 
    item.html || 
    item.Content || 
    item.content || 
    item.Article || 
    item.article;
  return Boolean(content && typeof content === 'string' && content.trim().length > 0);
}

export default function ResourceDetailPage({ slug: propSlug, folder, year, stage, stream, navigate, article: propArticle, initialArticle, item }) {
  const { data, loading: cmsLoading, isFetched: cmsFetched } = useCMSData();

  // Extract target slug directly from props OR URL path fallback
  const pathSlug = typeof window !== 'undefined' ? window.location.pathname.split('/').filter(Boolean).pop() : '';
  const rawTarget = propSlug || pathSlug || '';
  const targetSlug = safeDecode(rawTarget).trim().toLowerCase();
  const targetNorm = normalizeKey(targetSlug);

  // Instant synchronous resolution if resource already exists in props, router state, or local cache
  const immediateResource = useMemo(() => {
    return getImmediateResource({ slug: targetSlug, propResource: propArticle || initialArticle || item });
  }, [targetSlug, propArticle, initialArticle, item]);

  // Single authoritative state: resolved resource + not found flag + detail loading state + retrying flag
  const [article, setArticle] = useState(immediateResource);
  const [isDetailLoading, setIsDetailLoading] = useState(() => !hasFullContent(immediateResource));
  const [isNotFound, setIsNotFound] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const resource = article;

  // Active resources from CMS
  const rawResources = Array.isArray(data?.resources) ? data.resources.filter(isItemActive) : [];

  // Sorted list of active resources (latest first)
  const sortedResources = useMemo(() => {
    return sortCurrentAffairsByDate(rawResources);
  }, [rawResources]);

  // Single authoritative resolver effect with live fetch fallback safeguard
  useEffect(() => {
    let isMounted = true;
    let isAborted = false;

    async function resolveTargetResource() {
      if (!targetSlug) {
        if (isMounted) {
          setIsNotFound(true);
          setIsDetailLoading(false);
        }
        return;
      }

      // 1. If we already have the matching resource in state AND it has full content, preserve it
      if (article && matchResourceInList([article], targetSlug) && hasFullContent(article)) {
        if (isMounted) {
          setIsNotFound(false);
          setIsDetailLoading(false);
        }
        return;
      }

      // 2. Immediate metadata resolution (0ms render of header, banner, date, summary)
      let currentRes = (article && matchResourceInList([article], targetSlug)) ? article : null;

      if (!currentRes) {
        const cached = getCachedResources();
        if (cached.length > 0) {
          const cachedMatch = matchResourceInList(cached, targetSlug);
          if (cachedMatch) {
            currentRes = cachedMatch;
            if (isMounted) {
              setArticle(cachedMatch);
              setIsNotFound(false);
            }
          }
        }
      }

      if (!currentRes && sortedResources.length > 0) {
        const found = matchResourceInList(sortedResources, targetSlug);
        if (found) {
          currentRes = found;
          if (isMounted) {
            setArticle(found);
            setIsNotFound(false);
          }
        }
      }

      // If currentRes already has full content, complete loading
      if (currentRes && hasFullContent(currentRes)) {
        if (isMounted) {
          setIsNotFound(false);
          setIsDetailLoading(false);
        }
        return;
      }

      // 3. Independent detail JSON fetch (/data/resources/[slug].json)
      if (isMounted) setIsDetailLoading(true);

      const slugToFetch = (currentRes && (currentRes.slug || currentRes.Slug))
        ? (currentRes.slug || currentRes.Slug)
        : targetSlug;

      try {
        const detailItem = await fetchResourceDetail(slugToFetch);
        if (isAborted || !isMounted) return;

        if (detailItem) {
          setArticle(prev => {
            return prev && matchResourceInList([prev], targetSlug)
              ? { ...prev, ...detailItem }
              : detailItem;
          });
          setIsNotFound(false);
          setIsDetailLoading(false);
          return;
        }
      } catch (err) {
        console.warn('[ResourceDetail] Detail JSON fetch failed:', err);
      }

      // 4. Fallback if detail fetch didn't return
      if (isMounted) {
        setIsDetailLoading(false);
        if (!currentRes) {
          if (!isCMSNetworkFetched() || cmsLoading || !cmsFetched) {
            return;
          }
          setIsNotFound(true);
        }
      }
    }

    resolveTargetResource();

    return () => {
      isMounted = false;
      isAborted = true;
    };
  }, [targetSlug, sortedResources, cmsFetched, cmsLoading]);

  // Resilient article index matching
  const currentIndex = useMemo(() => {
    if (!sortedResources || sortedResources.length === 0) return -1;
    if (!article) return -1;
    const artId = String(article?.id || article?.Id || article?.docId || article?.Doc_ID || article?.ID || '').toLowerCase().trim();
    const artSlug = (article?.Slug || article?.slug || '').toLowerCase().trim();
    return sortedResources.findIndex(a => {
      if (!a || typeof a !== 'object') return false;
      const aId = String(a?.id || a?.Id || a?.docId || a?.Doc_ID || a?.ID || '').toLowerCase().trim();
      const aSlug = (a?.Slug || a?.slug || '').toLowerCase().trim();
      if (artId && aId && artId === aId) return true;
      if (artSlug && aSlug && artSlug === aSlug) return true;
      return false;
    });
  }, [sortedResources, article]);

  // Manual retry handler
  const handleManualRetry = async () => {
    setIsRetrying(true);
    setIsNotFound(false);
    setIsDetailLoading(true);
    try {
      const detailItem = await fetchResourceDetail(targetSlug);
      if (detailItem) {
        setArticle(prev => ({ ...prev, ...detailItem }));
        setIsNotFound(false);
        setIsDetailLoading(false);
        return;
      }
      const freshData = await fetchCMSData(true);
      const liveList = (freshData && Array.isArray(freshData.resources))
        ? freshData.resources.filter(isItemActive)
        : [];
      const match = matchResourceInList(liveList, targetSlug);
      if (match) {
        setArticle(match);
        setIsNotFound(false);
      } else {
        setIsNotFound(true);
      }
    } catch (err) {
      console.warn('[CMS Sync] Manual force refresh failed:', err);
      setIsNotFound(true);
    } finally {
      setIsRetrying(false);
      setIsDetailLoading(false);
    }
  };

  // Persist resolved resource to window memory cache for instant reads
  useEffect(() => {
    if (article && typeof window !== 'undefined') {
      window.__RESOURCES_CACHE__ = window.__RESOURCES_CACHE__ || [];
      if (!window.__RESOURCES_CACHE__.some(a => (a.id && a.id === article.id) || (a.Slug && a.Slug === article.Slug) || (a.slug && a.slug === article.slug))) {
        window.__RESOURCES_CACHE__.push(article);
      }
    }
  }, [article]);

  // Determine if this resource is in the syllabus context
  const isSyllabus = useMemo(() => {
    if (folder === 'upsc-syllabus') return true;
    if (article && isSyllabusResource(article)) return true;
    return false;
  }, [folder, article]);

  // Determine if this resource is in the PYQ context
  const isPYQ = useMemo(() => {
    if (folder === 'pyqs') return true;
    if (article && isPYQResource(article)) return true;
    return false;
  }, [folder, article]);

  // Detected examination year for PYQ
  const detectedYear = useMemo(() => {
    if (year) return year;
    if (article) return extractPYQYear(article);
    return 'General';
  }, [year, article]);

  // Detected examination stage for PYQ (Prelims vs Mains)
  const detectedStage = useMemo(() => {
    if (stage) {
      if (/prelims|preliminary/i.test(stage)) return 'Prelims';
      if (/mains|main\b/i.test(stage)) return 'Mains';
    }
    if (article) return extractPYQStage(article);
    return 'Mains';
  }, [stage, article]);

  // Detected category/stream for PYQ (General Studies, CSAT, Essay, Optional)
  const detectedCategory = useMemo(() => {
    if (stream) {
      const s = stream.toLowerCase();
      if (s === 'general-studies' || s === 'gs') return 'General Studies';
      if (s === 'csat') return 'CSAT';
      if (s === 'essay') return 'Essay';
      if (s === 'optional') return 'Optional';
    }
    if (article) return extractPYQCategory(article);
    return 'General Studies';
  }, [stream, article]);

  const paperName = useMemo(() => {
    if (!article) return 'Question Paper';
    return extractPYQPaperLabel(article) || extractPYQPaperName(article);
  }, [article]);

  // Context-aware resource list for previous/next navigation
  const contextResources = useMemo(() => {
    if (isPYQ) {
      let pyqList = sortedResources.filter(isPYQResource);
      if (detectedYear && detectedYear !== 'General') {
        pyqList = pyqList.filter(p => String(extractPYQYear(p)) === String(detectedYear));
      }
      if (detectedStage) {
        pyqList = pyqList.filter(p => extractPYQStage(p) === detectedStage);
      }
      return pyqList.length > 0 ? sortPYQPapers(pyqList) : sortedResources;
    }
    if (isSyllabus) {
      const syllabusList = sortedResources.filter(isSyllabusResource);
      return syllabusList.length > 0 ? syllabusList : sortedResources;
    }
    const nonSyllabusList = sortedResources.filter(a => !isSyllabusResource(a) && !isPYQResource(a));
    return nonSyllabusList.length > 0 ? nonSyllabusList : sortedResources;
  }, [sortedResources, isPYQ, isSyllabus, detectedYear, detectedStage]);

  const contextIndex = useMemo(() => {
    if (!article || !contextResources || contextResources.length === 0) return -1;
    return contextResources.findIndex(art => {
      const artTitle = art.Title || art.title || '';
      const artSlug = art.slug || art.Slug || createSlug(artTitle);
      const docId = art.docId || art.Doc_ID || art.id || '';

      return (
        artSlug === targetSlug ||
        normalizeKey(artSlug) === targetNorm ||
        normalizeKey(artTitle) === targetNorm ||
        (docId && normalizeKey(docId) === targetNorm)
      );
    });
  }, [contextResources, article, targetSlug, targetNorm]);

  const prevArticle = contextIndex > 0 ? contextResources[contextIndex - 1] : null;
  const nextArticle = contextIndex >= 0 && contextIndex < contextResources.length - 1 ? contextResources[contextIndex + 1] : null;

  // Extract article fields
  const title = article?.Title || article?.title || 'Study Resource';
  const date = formatDisplayDate(article?.Date || article?.date) || 'Recent';
  const category = article?.Category || article?.category || 'Study Material';
  const rawBanner = article?.Banner_Image || article?.banner_image || article?.Banner || article?.banner || article?.Image || article?.image;
  const bannerImage = getDirectImageUrl(rawBanner);
  const shortSummary = article?.Short_Summary || article?.short_summary || article?.Summary || article?.summary || article?.Description || article?.description || '';

  // Extract static Full_Content payload
  const rawFullContent = 
    article?.Full_Content || 
    article?.full_content || 
    article?.Article_HTML || 
    article?.article_html || 
    article?.HTML_Content || 
    article?.html_content || 
    article?.Content_HTML || 
    article?.content_html || 
    article?.HTML || 
    article?.html || 
    article?.Content || 
    article?.content || 
    article?.Article || 
    article?.article || 
    '';

  const fullContentHtml = rawFullContent ? cleanDocHtml(rawFullContent) : '';
  const readingTime = estimateReadingTime(fullContentHtml || shortSummary);

  // Parse structured questions for PYQ layout
  const { questions: pyqQuestions, downloadLink: pyqDownloadLink } = useMemo(() => {
    if (!isPYQ || !rawFullContent) return { questions: [], downloadLink: null };
    return parsePYQQuestions(rawFullContent);
  }, [isPYQ, rawFullContent]);

  // Dynamic Question Count and Maximum Marks Calculation
  const totalQuestions = pyqQuestions.length;

  const maximumMarks = useMemo(() => {
    if (!pyqQuestions || pyqQuestions.length === 0) return null;

    const isOptional = 
      /optional/i.test(title) || 
      /optional/i.test(paperName) || 
      /optional/i.test(category) ||
      (
        pyqQuestions.some(q => q.qNum === 8) && 
        pyqQuestions.some(q => q.sectionHeader && /SECTION\s*[-–—]?\s*B/i.test(q.sectionHeader)) && 
        !/essay/i.test(title) &&
        pyqQuestions.length <= 25
      );

    const isEssay = 
      /essay/i.test(title) || 
      /essay/i.test(paperName) || 
      /essay/i.test(category) || 
      (pyqQuestions.length === 8 && pyqQuestions.every(q => {
        const m = parseInt(String(q.marks).replace(/[^\d]/g, ''), 10);
        return m === 125;
      }));

    if (isEssay) {
      // UPSC Essay paper: candidates choose two 125-mark topics (1 from Section A, 1 from Section B)
      // Cap/evaluate to intended 250 marks (125 * 2)
      const firstQMarks = parseInt(String(pyqQuestions[0]?.marks).replace(/[^\d]/g, ''), 10) || 125;
      return firstQMarks * 2;
    }

    if (isOptional) {
      // UPSC Optional paper: candidates attempt 5 out of 8 questions (Total = 250 Marks)
      return 250;
    }

    // For all other papers (GS 1, 2, 3, 4):
    // Sum numeric marks parsed from each individual question
    const sum = pyqQuestions.reduce((acc, q) => {
      const m = parseInt(String(q.marks).replace(/[^\d]/g, ''), 10) || 0;
      return acc + m;
    }, 0);

    return sum > 0 ? sum : 250;
  }, [pyqQuestions, title, paperName, category]);

  // Direct PDF Download Link: converts Google Drive previews into automatic direct downloads
  const rawDownloadLink = pyqDownloadLink || article?.PDF_Link || article?.pdf_link || article?.Download_Link || article?.download_link || null;
  const directDownloadUrl = useMemo(() => getDirectDownloadUrl(rawDownloadLink), [rawDownloadLink]);

  // Interactive collapsible answer state for PYQ question cards
  const [expandedAnswers, setExpandedAnswers] = useState(new Set());

  const toggleAnswer = (key) => {
    setExpandedAnswers(prev => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const jumpToQuestion = (id) => {
    const el = document.getElementById(`q-${id}`);
    if (el) {
      const headerEl = document.getElementById('site-main-header');
      const headerHeight = headerEl ? headerEl.offsetHeight : 146;
      const jumpBarEl = document.getElementById('pyq-jump-bar');
      const jumpBarHeight = jumpBarEl ? jumpBarEl.offsetHeight : 54;
      const totalOffset = -(headerHeight + jumpBarHeight + 20);
      const y = el.getBoundingClientRect().top + window.pageYOffset + totalOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const navigateToResource = (art) => {
    if (!art) return;
    const artTitle = art.Title || art.title || '';
    const artSlug = art.slug || art.Slug || art.id || art.ID || createSlug(artTitle);
    if (isPYQ || isPYQResource(art)) {
      navigate(getPYQPaperUrl(art));
    } else if (isSyllabus) {
      navigate(`/resources/upsc-syllabus/${artSlug}`);
    } else {
      navigate(`/resources/${artSlug}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // SEO & Dynamic Metadata: Document Title, Meta Description, Canonical Link, and JSON-LD Schema
  useEffect(() => {
    if (article && title) {
      const articleSlug = article.slug || article.Slug || createSlug(title);
      const isoDate = formatToYMD(article.Date || article.date);

      // 1. Set document title
      let pageTitle = `${title} | Akella Raghavendra's e-Gurukulam for IAS`;
      if (isPYQ) {
        pageTitle = `${paperName} (${detectedYear}) - UPSC ${detectedStage} PYQs | Akella Raghavendra's e-Gurukulam for IAS`;
      } else if (isSyllabus) {
        pageTitle = `${title} - UPSC Civil Services Syllabus | Akella Raghavendra's e-Gurukulam for IAS`;
      }
      document.title = pageTitle;

      // 2. Set / update meta description
      let metaDesc = document.querySelector('meta[name="description"]');
      if (!metaDesc) {
        metaDesc = document.createElement('meta');
        metaDesc.setAttribute('name', 'description');
        document.head.appendChild(metaDesc);
      }
      const descContent = shortSummary || `${title} - In-depth study resource and analytical notes by e-Gurukulam for IAS.`;
      metaDesc.setAttribute('content', descContent);

      // 3. Set / update canonical link (Specific syllabus and PYQ canonical paths take strict priority)
      let canonicalUrl = '';
      if (isPYQ) {
        const stageStr = detectedStage ? detectedStage.toLowerCase() : 'mains';
        if (detectedYear && detectedYear !== 'General') {
          canonicalUrl = `https://egurukulamforias.com/resources/pyqs/${detectedYear}/${stageStr}/${articleSlug}`;
        } else {
          canonicalUrl = `https://egurukulamforias.com/resources/pyqs/${stageStr}/${articleSlug}`;
        }
      } else if (isSyllabus || folder === 'upsc-syllabus') {
        canonicalUrl = `https://egurukulamforias.com/resources/upsc-syllabus/${articleSlug}`;
      } else if (folder === 'pyqs') {
        const stageStr = stage ? stage.toLowerCase() : (detectedStage ? detectedStage.toLowerCase() : 'mains');
        if (year) {
          canonicalUrl = `https://egurukulamforias.com/resources/pyqs/${year}/${stageStr}/${articleSlug}`;
        } else {
          canonicalUrl = `https://egurukulamforias.com/resources/pyqs/${stageStr}/${articleSlug}`;
        }
      } else {
        canonicalUrl = `https://egurukulamforias.com/resources/${articleSlug}`;
      }

      let canonicalLink = document.querySelector('link[rel="canonical"]');
      if (!canonicalLink) {
        canonicalLink = document.createElement('link');
        canonicalLink.setAttribute('rel', 'canonical');
        document.head.appendChild(canonicalLink);
      }
      canonicalLink.setAttribute('href', canonicalUrl);

      // 4. Set / update meta keywords for Google AI indexing
      let metaKeywords = document.querySelector('meta[name="keywords"]');
      if (!metaKeywords) {
        metaKeywords = document.createElement('meta');
        metaKeywords.setAttribute('name', 'keywords');
        document.head.appendChild(metaKeywords);
      }
      const keywordsList = [
        'UPSC', 'IAS', 'Civil Services Examination',
        title,
        paperName,
        category,
        detectedYear !== 'General' ? `UPSC ${detectedYear}` : null,
        detectedStage ? `UPSC ${detectedStage}` : null,
        isPYQ ? 'Previous Year Questions' : null,
        isPYQ ? 'PYQ' : null,
        isSyllabus ? 'UPSC Syllabus' : null,
        'Akella Raghavendra', 'e-Gurukulam for IAS'
      ].filter(Boolean).join(', ');
      metaKeywords.setAttribute('content', keywordsList);

      // 5. Open Graph & Twitter Social Metadata
      const updateMetaTag = (attr, key, val) => {
        let el = document.querySelector(`meta[${attr}="${key}"]`);
        if (!el) {
          el = document.createElement('meta');
          el.setAttribute(attr, key);
          document.head.appendChild(el);
        }
        el.setAttribute('content', val);
      };

      const posterImg = bannerImage
        ? (bannerImage.startsWith('http') ? bannerImage : `https://egurukulamforias.com${bannerImage}`)
        : 'https://egurukulamforias.com/images/egurukulam_logo.png';

      updateMetaTag('property', 'og:type', 'article');
      updateMetaTag('property', 'og:title', pageTitle);
      updateMetaTag('property', 'og:description', descContent);
      updateMetaTag('property', 'og:url', canonicalUrl);
      updateMetaTag('property', 'og:image', posterImg);
      updateMetaTag('name', 'twitter:card', 'summary_large_image');
      updateMetaTag('name', 'twitter:title', pageTitle);
      updateMetaTag('name', 'twitter:description', descContent);
      updateMetaTag('name', 'twitter:image', posterImg);

      // 6. Inject semantic Schema.org JSON-LD in head
      const schemaId = 'resource-schema-jsonld';
      let schemaScript = document.getElementById(schemaId);
      if (!schemaScript) {
        schemaScript = document.createElement('script');
        schemaScript.id = schemaId;
        schemaScript.type = 'application/ld+json';
        document.head.appendChild(schemaScript);
      }

      const authorObj = [{
        '@type': 'Person',
        'name': 'Akella Raghavendra',
        'url': 'https://egurukulamforias.com/about'
      }];

      const publisherObj = {
        '@type': 'Organization',
        'name': 'e-Gurukulam for IAS',
        'logo': {
          '@type': 'ImageObject',
          'url': 'https://egurukulamforias.com/favicon-192x192.png'
        }
      };

      let schemaData = null;

      if (isPYQ) {
        const questionItems = (pyqQuestions || []).slice(0, 30).map((q, idx) => {
          const qText = q.text || `Question ${q.displayNum || (idx + 1)}`;
          const qItem = {
            '@type': 'Question',
            'name': `Question ${q.displayNum || q.qNum || (idx + 1)}`,
            'text': qText
          };
          if (q.modelAnswer) {
            const cleanAns = cleanDocHtml(q.modelAnswer).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 1000);
            if (cleanAns) {
              qItem.acceptedAnswer = {
                '@type': 'Answer',
                'text': cleanAns
              };
            }
          }
          return qItem;
        });

        schemaData = {
          '@context': 'https://schema.org',
          '@type': 'Quiz',
          'name': `${title} | UPSC Civil Services Examination`,
          'headline': title,
          'description': descContent,
          'educationalAlignment': {
            '@type': 'AlignmentObject',
            'alignmentType': 'educationalSubject',
            'educationalFramework': 'UPSC Civil Services Examination',
            'targetName': `${detectedStage} Examination - ${paperName || 'General Studies'}`
          },
          'about': [
            { '@type': 'Thing', 'name': 'UPSC Civil Services Examination' },
            { '@type': 'Thing', 'name': `UPSC ${detectedStage}` },
            { '@type': 'Thing', 'name': paperName || 'General Studies' },
            ...(detectedYear && detectedYear !== 'General' ? [{ '@type': 'Thing', 'name': `UPSC ${detectedYear}` }] : [])
          ],
          ...(questionItems.length > 0 ? { 'hasPart': questionItems } : {}),
          'datePublished': isoDate,
          'dateModified': isoDate,
          'author': authorObj,
          'publisher': publisherObj,
          'mainEntityOfPage': {
            '@type': 'WebPage',
            '@id': canonicalUrl
          }
        };
      } else if (isSyllabus) {
        schemaData = {
          '@context': 'https://schema.org',
          '@type': 'Course',
          'name': `${title} - UPSC Civil Services Syllabus`,
          'description': descContent,
          'provider': {
            '@type': 'Organization',
            'name': 'e-Gurukulam for IAS',
            'url': 'https://egurukulamforias.com'
          },
          'educationalAlignment': {
            '@type': 'AlignmentObject',
            'alignmentType': 'educationalSubject',
            'educationalFramework': 'UPSC Civil Services Examination',
            'targetName': title
          },
          'about': [
            { '@type': 'Thing', 'name': 'UPSC Civil Services Examination' },
            { '@type': 'Thing', 'name': 'UPSC Syllabus' },
            { '@type': 'Thing', 'name': title }
          ],
          'hasCourseInstance': {
            '@type': 'CourseInstance',
            'courseMode': 'blended',
            'courseWorkload': 'Self-paced comprehensive syllabus analysis'
          },
          'datePublished': isoDate,
          'dateModified': isoDate,
          'author': authorObj,
          'publisher': publisherObj,
          'mainEntityOfPage': {
            '@type': 'WebPage',
            '@id': canonicalUrl
          }
        };
      } else {
        schemaData = {
          '@context': 'https://schema.org',
          '@type': 'Article',
          'headline': title,
          'description': descContent,
          'image': posterImg ? [posterImg] : [],
          'educationalAlignment': {
            '@type': 'AlignmentObject',
            'alignmentType': 'educationalSubject',
            'educationalFramework': 'UPSC Civil Services Examination',
            'targetName': category || 'General Studies'
          },
          'datePublished': isoDate,
          'dateModified': isoDate,
          'author': authorObj,
          'publisher': publisherObj,
          'mainEntityOfPage': {
            '@type': 'WebPage',
            '@id': canonicalUrl
          }
        };
      }

      schemaScript.textContent = JSON.stringify(schemaData);

      // 7. Inject BreadcrumbList JSON-LD
      const breadcrumbScriptId = 'resource-breadcrumbs-jsonld';
      let breadcrumbScript = document.getElementById(breadcrumbScriptId);
      if (!breadcrumbScript) {
        breadcrumbScript = document.createElement('script');
        breadcrumbScript.id = breadcrumbScriptId;
        breadcrumbScript.type = 'application/ld+json';
        document.head.appendChild(breadcrumbScript);
      }

      const breadcrumbsItems = [
        {
          '@type': 'ListItem',
          'position': 1,
          'name': 'Home',
          'item': 'https://egurukulamforias.com/'
        },
        {
          '@type': 'ListItem',
          'position': 2,
          'name': isPYQ ? 'Previous Year Questions' : (isSyllabus ? 'Syllabus' : 'Resources'),
          'item': isPYQ ? 'https://egurukulamforias.com/resources/pyqs' : (isSyllabus ? 'https://egurukulamforias.com/resources/upsc-syllabus' : 'https://egurukulamforias.com/resources')
        },
        {
          '@type': 'ListItem',
          'position': 3,
          'name': title,
          'item': canonicalUrl
        }
      ];

      breadcrumbScript.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        'itemListElement': breadcrumbsItems
      });
    }

    return () => {
      // Clean up JSON-LD on unmount
      const schemaScript = document.getElementById('resource-schema-jsonld');
      if (schemaScript) {
        schemaScript.remove();
      }
      const bcScript = document.getElementById('resource-breadcrumbs-jsonld');
      if (bcScript) {
        bcScript.remove();
      }
      // Reset og:type to website
      const ogType = document.querySelector('meta[property="og:type"]');
      if (ogType) ogType.setAttribute('content', 'website');
    };
  }, [article, title, shortSummary, bannerImage, isPYQ, isSyllabus, detectedYear, detectedStage, paperName, pyqQuestions, category]);

  // Intercept clicks on internal links within article HTML to prevent full page reloads
  const handleContentClick = (e) => {
    const anchor = e.target.closest('a');
    if (!anchor) return;

    const href = anchor.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;

    try {
      const url = new URL(href, window.location.origin);
      const isInternal = 
        url.origin === window.location.origin || 
        url.hostname.includes('egurukulamforias') ||
        url.hostname === 'localhost' ||
        url.hostname === '127.0.0.1';

      if (isInternal) {
        e.preventDefault();
        const targetPath = url.pathname + url.search + url.hash;
        navigate(targetPath);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      if (href.startsWith('/')) {
        e.preventDefault();
        navigate(href);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  // 3. Catching Route Hydration Delays & Loading Condition
  const isRouterReady = Boolean(targetSlug && targetSlug.length > 0);
  const isNetworkPending = !isCMSNetworkFetched();
  const isLoading = !article && !isNotFound && (cmsLoading || !cmsFetched || isNetworkPending || isRetrying);

  // 1. INLINE LIGHTWEIGHT SKELETON PLACEHOLDER WHILE ROUTE/DATA IS SYNCING
  // Keeps header, navigation, and page framework mounted immediately
  if (!isRouterReady || isLoading) {
    const backLink = folder === 'upsc-syllabus' 
      ? '/resources/upsc-syllabus' 
      : folder === 'pyqs' 
        ? (year ? `/resources/pyqs/${year}` : '/resources/pyqs') 
        : '/resources';
    const backLabel = folder === 'upsc-syllabus' 
      ? 'Back to UPSC Syllabus' 
      : folder === 'pyqs' 
        ? (year ? `Back to ${year} PYQs` : 'Back to All PYQs') 
        : 'Back to Resources';

    return (
      <main className="min-h-screen bg-[#FFFDF8] text-[#221814] py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-8 animate-pulse">
          <div 
            className="sticky z-20 bg-[#FAF6EE] p-4 sm:p-5 rounded-3xl border border-[#D5C3B0] shadow-sm flex items-center justify-between" 
            style={{ top: 'var(--site-header-height, 134px)' }}
          >
            <button
              type="button"
              onClick={() => navigate(backLink)}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-serif font-bold text-[#8C3A27] hover:text-[#732D1B] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{backLabel}</span>
            </button>
            <div className="h-4 w-28 bg-[#D5C3B0]/30 rounded-full"></div>
          </div>

          <div className="space-y-6 pt-4">
            <div className="flex gap-2">
              <div className="h-6 w-24 bg-[#D5C3B0]/30 rounded-md"></div>
              <div className="h-6 w-32 bg-[#D5C3B0]/20 rounded-md"></div>
            </div>
            <div className="h-10 sm:h-14 w-4/5 bg-[#D5C3B0]/30 rounded-2xl"></div>
            <div className="h-4 w-48 bg-[#D5C3B0]/20 rounded-md"></div>
            <div className="h-72 w-full bg-[#D5C3B0]/15 rounded-3xl mt-6"></div>
            <div className="space-y-3 pt-4">
              <div className="h-4 w-full bg-[#D5C3B0]/20 rounded"></div>
              <div className="h-4 w-11/12 bg-[#D5C3B0]/20 rounded"></div>
              <div className="h-4 w-4/5 bg-[#D5C3B0]/20 rounded"></div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // 2. RESOURCE NOT FOUND STATE (ONLY AFTER LIVE CMS QUERY IS CONFIRMED COMPLETE)
  if (!article) {
    const backLink = folder === 'upsc-syllabus' 
      ? '/resources/upsc-syllabus' 
      : folder === 'pyqs' 
        ? (year ? `/resources/pyqs/${year}` : '/resources/pyqs') 
        : '/resources';
    const backLabel = folder === 'upsc-syllabus' 
      ? 'Back to UPSC Syllabus' 
      : folder === 'pyqs' 
        ? (year ? `Back to ${year} PYQs` : 'Back to All PYQs') 
        : 'Back to Resources';

    const recentResources = sortedResources.slice(0, 3);

    return (
      <main className="min-h-screen bg-[#FFFDF8] text-[#221814] py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-10">
          {/* Top Sub-bar with header height offset */}
          <div 
            className="sticky z-20 bg-[#FAF6EE] p-4 sm:p-5 rounded-3xl border border-[#D5C3B0] shadow-sm flex items-center justify-between" 
            style={{ top: 'var(--site-header-height, 134px)' }}
          >
            <button
              type="button"
              onClick={() => navigate(backLink)}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-serif font-bold text-[#8C3A27] hover:text-[#732D1B] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{backLabel}</span>
            </button>
            <span className="text-xs font-mono font-bold text-[#7A6B5D] uppercase tracking-wider">
              Knowledge Repository
            </span>
          </div>

          {/* Clean Editorial Notice Card */}
          <div className="bg-[#FAF6EE] p-8 sm:p-10 rounded-3xl border border-[#D5C3B0] shadow-sm text-center space-y-4 max-w-2xl mx-auto">
            <div className="w-12 h-12 rounded-full bg-[#8C3A27]/10 text-[#8C3A27] flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <h1 className="font-serif-header text-2xl sm:text-3xl font-extrabold text-[#221814]">
              Resource Archived or Moved
            </h1>
            <p className="text-xs sm:text-sm font-serif italic text-[#5C4028] font-semibold leading-relaxed max-w-lg mx-auto">
              The requested study resource or paper could not be located in our active index. Explore our latest available materials below, or retry fetching.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleManualRetry}
                disabled={isRetrying}
                className="btn-terracotta-pill text-xs py-2.5 px-6 font-serif font-bold cursor-pointer inline-flex items-center gap-2"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRetrying ? 'animate-spin' : ''}`} />
                <span>{isRetrying ? 'Checking Live Sheet...' : 'Retry Fetch'}</span>
              </button>
              <Link
                to={backLink}
                navigate={navigate}
                className="btn-terracotta-outline-pill text-xs py-2.5 px-6 font-serif font-bold cursor-pointer inline-flex items-center gap-2 no-underline"
              >
                <span>{backLabel}</span>
                <ArrowLeft className="w-4 h-4 rotate-180" />
              </Link>
            </div>
          </div>

          {/* Latest Available Resources Grid */}
          {recentResources.length > 0 && (
            <div className="space-y-6 pt-4">
              <div className="flex items-center justify-between border-b border-[#D5C3B0]/60 pb-3">
                <h2 className="font-serif-header text-xl sm:text-2xl font-bold text-[#221814]">
                  Latest Available Resources
                </h2>
                <Link
                  to="/resources"
                  navigate={navigate}
                  className="text-xs font-serif font-bold text-[#8C3A27] hover:text-[#732D1B] hover:underline cursor-pointer no-underline"
                >
                  View All &rarr;
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {recentResources.map((item, idx) => {
                  const itemTitle = item.Title || item.title || 'Study Resource';
                  const itemDate = formatDisplayDate(item.Date || item.date) || 'Recent';
                  const itemCategory = item.Category || item.category || 'Study Material';
                  const itemSlug = item.slug || item.Slug || createSlug(itemTitle);
                  const itemSummary = item.Short_Summary || item.short_summary || item.Summary || item.summary || item.Description || item.description || '';

                  let targetUrl = `/resources/${encodeURIComponent(itemSlug)}`;
                  if (isSyllabusResource(item)) {
                    targetUrl = `/resources/upsc-syllabus/${encodeURIComponent(itemSlug)}`;
                  } else if (isPYQResource(item)) {
                    targetUrl = getPYQPaperUrl(item);
                  }

                  return (
                    <Link
                      key={idx}
                      to={targetUrl}
                      navigate={navigate}
                      state={{ resource: item }}
                      className="card-parchment-3d rounded-2xl bg-[#FFFDF8] border border-[#D5C3B0] overflow-hidden flex flex-col justify-between hover:border-[#8C3A27] transition-all shadow-sm group text-left cursor-pointer p-6 space-y-4 no-underline"
                    >
                      <div className="space-y-3 flex-1">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <span className="inline-flex items-center gap-1.5 font-mono text-[#8C3A27] font-bold bg-[#8C3A27]/10 px-2.5 py-1 rounded-md border border-[#8C3A27]/20">
                            <Tag className="w-3 h-3" />
                            <span>{itemCategory}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 font-serif text-[#7A6B5D] italic font-semibold">
                            <Calendar className="w-3 h-3" />
                            <span>{itemDate}</span>
                          </span>
                        </div>

                        <h3 className="font-serif-header text-base font-bold text-[#221814] leading-snug group-hover:text-[#8C3A27] transition-colors line-clamp-2">
                          {itemTitle}
                        </h3>

                        {itemSummary && (
                          <p className="text-xs text-[#3D3028] font-sans font-medium leading-relaxed line-clamp-3">
                            {itemSummary}
                          </p>
                        )}
                      </div>

                      <div className="pt-2">
                        <span
                          className="w-full inline-flex items-center justify-center gap-2 btn-terracotta-outline-pill text-xs py-2 px-4 font-serif font-bold transition-all cursor-pointer group/btn group-hover:bg-[#8C3A27] group-hover:text-white"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>OPEN RESOURCE &rarr;</span>
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>
    );
  }

  // ==========================================================================
  // LEVEL 3: DEDICATED UPSC QUESTION PAPER LAYOUT (isPYQ === true)
  // ==========================================================================
  if (isPYQ) {
    const stageSlug = detectedStage.toLowerCase();
    const backToStageUrl = detectedYear && detectedYear !== 'General' 
      ? `/resources/pyqs/${detectedYear}/${stageSlug}` 
      : `/resources/pyqs/${stageSlug}`;
    const backToStageLabel = detectedYear && detectedYear !== 'General' 
      ? `Back to ${detectedYear} ${detectedStage} Papers` 
      : `Back to All ${detectedStage} Papers`;

    return (
      <div className="min-h-screen bg-[#FFFDF8] text-[#221814] py-12 px-4 sm:px-6 lg:px-8 select-text">
        <div className="max-w-4xl mx-auto space-y-8 animate-fade-in text-left">
          
          {/* 1. TOP BREADCRUMB NAVIGATION */}
          <div className="bg-[#FAF6EE] p-4 sm:p-5 rounded-3xl border border-[#D5C3B0] shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate(backToStageUrl)}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-serif font-bold text-[#8C3A27] hover:text-[#732D1B] transition-colors cursor-pointer group"
              >
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                <span>{backToStageLabel}</span>
              </button>

              <div className="hidden md:flex items-center gap-1.5 text-xs font-serif font-medium text-[#7A6B5D] pl-3 border-l border-[#D5C3B0]/60">
                <span onClick={() => navigate('/resources')} className="hover:text-[#8C3A27] cursor-pointer">Resources</span>
                <span>/</span>
                <span onClick={() => navigate('/resources/pyqs')} className="hover:text-[#8C3A27] cursor-pointer">PYQs</span>
                {detectedYear && detectedYear !== 'General' && (
                  <>
                    <span>/</span>
                    <span onClick={() => navigate(`/resources/pyqs/${detectedYear}`)} className="hover:text-[#8C3A27] cursor-pointer font-bold text-[#8C3A27]">{detectedYear}</span>
                  </>
                )}
                <span>/</span>
                <span onClick={() => navigate(`/resources/pyqs/${detectedYear}/${stageSlug}`)} className="hover:text-[#8C3A27] cursor-pointer font-bold text-[#8C3A27]">{detectedStage}</span>
                <span>/</span>
                <span className="text-[#5C4028] font-bold">{detectedCategory}</span>
              </div>
            </div>

            {/* Right Badges */}
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-mono text-[#8C3A27] font-bold bg-[#8C3A27]/10 px-3 py-1 rounded-md border border-[#8C3A27]/20">
                <Tag className="w-3.5 h-3.5" />
                <span>{detectedCategory}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[#5C4028] font-bold bg-[#FAF6EE] px-2.5 py-1 rounded-md border border-[#D5C3B0]">
                <FileText className="w-3.5 h-3.5 text-[#8C3A27]" />
                <span>{totalQuestions} Questions</span>
              </span>
              {maximumMarks && (
                <span className="inline-flex items-center gap-1.5 font-mono text-[#5C4028] font-bold bg-[#FAF6EE] px-2.5 py-1 rounded-md border border-[#D5C3B0]">
                  <Award className="w-3.5 h-3.5 text-[#8C3A27]" />
                  <span>{maximumMarks} Marks</span>
                </span>
              )}
              {directDownloadUrl && (
                <a
                  href={directDownloadUrl}
                  download={`${createSlug(title || 'official-question-paper')}.pdf`}
                  className="inline-flex items-center gap-1 text-xs font-mono font-bold bg-[#8C3A27] text-white px-2.5 py-1 rounded-md hover:bg-[#732415] transition-colors shadow-2xs cursor-pointer"
                  title="Download Official Question Paper (PDF)"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">PDF</span>
                </a>
              )}
            </div>
          </div>

          {/* 2. STICKY QUESTION JUMP INDEX (Q1 TO Q20) */}
          {pyqQuestions.length > 0 && (
            <div 
              id="pyq-jump-bar"
              className="sticky z-20 bg-[#FAF6EE] p-3 rounded-2xl border border-[#D5C3B0] shadow-md flex items-center gap-2 overflow-x-auto scrollbar-thin transition-all"
              style={{ top: 'var(--site-header-height, 134px)' }}
            >
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#7A6B5D] shrink-0 pl-1 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-[#8C3A27]" />
                <span>Questions:</span>
              </span>
              <div className="flex items-center gap-1.5">
                {pyqQuestions.map((q) => {
                  const qKey = q.idKey || q.qNum;
                  return (
                    <button
                      key={qKey}
                      type="button"
                      onClick={() => jumpToQuestion(qKey)}
                      className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-[#FFFDF8] hover:bg-[#8C3A27] text-[#221814] hover:text-white border border-[#D5C3B0] hover:border-[#8C3A27] transition-all shrink-0 cursor-pointer shadow-2xs whitespace-nowrap"
                    >
                      {q.displayNum || `Q${q.qNum}`}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. UNIFIED "QUESTION PAPER" BOOKLET CONTAINER */}
          <div className="pyq-paper card-parchment-3d rounded-3xl bg-[#FFFDF8] border-2 border-[#8C3A27]/30 shadow-md relative overflow-hidden">
            {/* Header Section */}
            <div className="bg-gradient-to-b from-[#FFFDF8] via-[#FAF6EE] to-[#F5ECE0] p-6 sm:p-10 text-center space-y-6 border-b border-[#D5C3B0]">
              {/* National Emblem & Crest Motif */}
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-[#FAF6EE] via-[#F4ECE1] to-[#EAE0D5] border-2 border-[#8C3A27]/40 mx-auto flex items-center justify-center shadow-inner relative">
                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full border border-dashed border-[#8C3A27]/60 flex items-center justify-center">
                  <BookOpen className="w-6 h-6 sm:w-8 sm:h-8 text-[#8C3A27]" />
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-xs sm:text-sm font-serif font-bold text-[#7A6B5D] tracking-widest uppercase">
                  संघ लोक सेवा आयोग
                </p>
                <h2 className="pyq-paper-org font-serif-header text-xl sm:text-2xl md:text-3xl font-extrabold text-[#221814] tracking-wider uppercase">
                  UNION PUBLIC SERVICE COMMISSION
                </h2>
                <p className="text-xs sm:text-sm font-mono font-bold text-[#8C3A27] uppercase tracking-wider pt-1">
                  CIVIL SERVICES ({detectedStage === 'Prelims' ? 'PRELIMINARY' : 'MAIN'}) EXAMINATION, {detectedYear}
                </p>
              </div>

              <div className="py-2.5 border-t-2 border-b-2 border-[#8C3A27]/30 max-w-2xl mx-auto">
                <h1 className="pyq-paper-title font-serif-header text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#6C1D18] tracking-tight uppercase">
                  {paperName}
                </h1>
              </div>

              {/* Exam Metadata Stats */}
              <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-xs sm:text-sm font-serif font-bold text-[#3D3028]">
                <div className="flex items-center gap-1.5 bg-[#FAF6EE] px-3.5 py-1.5 rounded-xl border border-[#D5C3B0] shadow-2xs">
                  <Clock className="w-4 h-4 text-[#8C3A27]" />
                  <span>Duration: 3 Hours</span>
                </div>
                <div className="flex items-center gap-1.5 bg-[#FAF6EE] px-3.5 py-1.5 rounded-xl border border-[#D5C3B0] shadow-2xs">
                  <Award className="w-4 h-4 text-[#8C3A27]" />
                  <span>Maximum Marks: {maximumMarks !== null ? maximumMarks : (isPYQ ? 250 : '—')}</span>
                </div>
                <div className="flex items-center gap-1.5 bg-[#FAF6EE] px-3.5 py-1.5 rounded-xl border border-[#D5C3B0] shadow-2xs">
                  <FileText className="w-4 h-4 text-[#8C3A27]" />
                  <span>Total Questions: {totalQuestions}</span>
                </div>
              </div>
            </div>

            {/* Inline Question List with Subtle Dividers */}
            <div className="divide-y divide-stone-200/80">
              {pyqQuestions.length > 0 ? (
                pyqQuestions.map((q, index) => {
                  const qKey = q.idKey || q.qNum;
                  const isAnswerExpanded = expandedAnswers.has(qKey);

                  return (
                    <React.Fragment key={qKey}>
                      {/* Section Divider Banner (e.g. SECTION - A, SECTION - B) */}
                      {q.sectionHeader && (
                        <div className="py-7 sm:py-9 px-4 text-center bg-gradient-to-r from-[#FAF6EE]/20 via-[#8C3A27]/8 to-[#FAF6EE]/20 border-y-2 border-[#8C3A27]/25 my-2 space-y-2">
                          <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-[#8C3A27]/10 border border-[#8C3A27]/30 text-[#6C1D18] font-serif-header font-extrabold text-sm sm:text-base tracking-widest uppercase shadow-2xs">
                            <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                            <span>{q.sectionHeader}</span>
                            <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                          </div>
                          {q.sectionInstructions && (
                            <p className="text-xs sm:text-sm font-serif italic text-[#5C4028] font-medium max-w-2xl mx-auto pt-1 leading-relaxed">
                              {q.sectionInstructions}
                            </p>
                          )}
                        </div>
                      )}

                      <div
                        id={`q-${qKey}`}
                        className="p-6 sm:p-10 space-y-4 transition-colors relative hover:bg-[#FAF6EE]/25"
                        style={{ scrollMarginTop: 'calc(var(--site-header-height, 146px) + 70px)' }}
                      >
                        {/* Question Top Bar */}
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <span className="min-w-8 h-8 px-2.5 sm:h-9 sm:min-w-9 sm:px-3 rounded-xl bg-[#6C1D18] text-white font-mono font-bold text-xs sm:text-sm flex items-center justify-center shadow-2xs shrink-0 whitespace-nowrap">
                              {q.displayNum || `Q${q.qNum}`}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="px-2.5 py-1 rounded-lg bg-[#8C3A27]/10 text-[#8C3A27] font-mono font-bold text-xs border border-[#8C3A27]/20 shadow-2xs">
                              {q.marks} Marks
                            </span>
                            {q.words && (
                              <span className="px-2.5 py-1 rounded-lg bg-[#FAF6EE] text-[#5C4028] font-mono font-semibold text-xs border border-[#D5C3B0] shadow-2xs">
                                {q.words} Words
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Question Prompt Body - Standard Single Paragraph or Sub-Clause Segregated List */}
                        {q.promptHtml ? (
                          <div 
                            className="font-sans text-stone-800 select-text space-y-1.5 pt-1"
                            dangerouslySetInnerHTML={{ __html: q.promptHtml }}
                            onClick={handleContentClick}
                          />
                        ) : (
                          <p className="font-sans text-stone-800 text-[17px] md:text-lg leading-relaxed font-normal pt-1 select-text">
                            {q.text}
                          </p>
                        )}

                        {/* COLLAPSIBLE MODEL ANSWER ACCORDION */}
                        {q.modelAnswer && (
                          <div className="pt-2">
                            {/* Toggle Button */}
                            <button
                              type="button"
                              onClick={() => toggleAnswer(qKey)}
                              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-serif font-bold transition-all cursor-pointer shadow-2xs ${
                                isAnswerExpanded
                                  ? 'bg-[#6C1D18] text-white border border-[#6C1D18] hover:bg-[#8C3A27]'
                                  : 'bg-[#8C3A27]/8 text-[#8C3A27] border border-[#8C3A27]/25 hover:bg-[#8C3A27]/15 hover:border-[#8C3A27]/40'
                              }`}
                              aria-expanded={isAnswerExpanded}
                              aria-controls={`answer-${qKey}`}
                            >
                              <span>{isAnswerExpanded ? 'Hide Model Answer' : 'View Model Answer'}</span>
                              {isAnswerExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>

                            {/* Smooth Expanding Container */}
                            <div
                              id={`answer-${qKey}`}
                              className={`grid transition-all duration-300 ease-in-out ${
                                isAnswerExpanded
                                  ? 'grid-rows-[1fr] opacity-100 mt-3.5'
                                  : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                              }`}
                            >
                              <div className="overflow-hidden">
                                <div className="rounded-2xl bg-gradient-to-br from-[#FFFDF8] via-[#FAF6EE] to-[#F5ECE0] border-l-4 border-[#6C1D18] border-r border-t border-b border-[#D5C3B0]/60 p-5 sm:p-6 shadow-2xs space-y-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5C3B0]/40 pb-2.5">
                                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[#6C1D18] bg-[#6C1D18]/10 px-2.5 py-0.5 rounded-md border border-[#6C1D18]/20">
                                      <Sparkles className="w-3 h-3 text-[#D4AF37]" />
                                      <span>Model Answer &amp; Faculty Synopsis</span>
                                    </span>
                                    {q.words && (
                                      <span className="text-[11px] font-mono text-[#7A6B5D] font-medium">
                                        Target: ~{q.words} Words
                                      </span>
                                    )}
                                  </div>

                                  <div
                                    className="doc-article-content text-stone-800 text-sm sm:text-base leading-relaxed font-sans [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1.5 [&_li]:leading-relaxed [&_strong]:font-bold [&_strong]:text-[#140C08] [&_blockquote]:border-l-2 [&_blockquote]:border-[#8C3A27] [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-[#5C4028]"
                                    dangerouslySetInnerHTML={{ __html: q.modelAnswer }}
                                    onClick={handleContentClick}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Question Footer Bar */}
                        <div className="pt-2 flex items-center text-xs text-[#7A6B5D] font-mono border-t border-[#D5C3B0]/30">
                          <span>UPSC CSE {detectedYear} &bull; {detectedStage} &bull; {paperName || 'Question Paper'}</span>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })
              ) : isDetailLoading ? (
                <div className="p-6 sm:p-10 space-y-6 animate-pulse">
                  <div className="h-6 w-32 bg-[#D5C3B0]/30 rounded-md"></div>
                  <div className="h-4 w-full bg-[#D5C3B0]/20 rounded"></div>
                  <div className="h-4 w-11/12 bg-[#D5C3B0]/20 rounded"></div>
                  <div className="h-4 w-4/5 bg-[#D5C3B0]/20 rounded"></div>
                  <div className="h-6 w-32 bg-[#D5C3B0]/30 rounded-md mt-8"></div>
                  <div className="h-4 w-full bg-[#D5C3B0]/20 rounded"></div>
                  <div className="h-4 w-5/6 bg-[#D5C3B0]/20 rounded"></div>
                </div>
              ) : fullContentHtml ? (
                <div 
                  className="p-6 sm:p-10 doc-article-content editorial-article-body prose prose-stone max-w-none text-stone-800 text-base md:text-lg leading-relaxed font-sans select-text my-4"
                  dangerouslySetInnerHTML={{ __html: fullContentHtml }} 
                  onClick={handleContentClick}
                />
              ) : (
                <div className="p-8 text-center space-y-3 bg-[#FAF6EE]">
                  <ShieldAlert className="w-10 h-10 text-[#8C3A27] mx-auto opacity-80" />
                  <h3 className="font-serif-header text-xl font-bold text-[#221814]">
                    Questions Content Finalizing
                  </h3>
                  <p className="text-xs sm:text-sm font-serif italic text-[#5C4028] font-semibold">
                    Questions for this examination paper are currently being updated by our faculty.
                  </p>
                </div>
              )}
            </div>

            {/* End of All Questions - Official PDF Download Section */}
            {directDownloadUrl && (
              <div className="p-6 sm:p-8 bg-[#FAF6EE] border-t border-[#D5C3B0] text-center">
                <a
                  href={directDownloadUrl}
                  download={`${createSlug(title || 'official-question-paper')}.pdf`}
                  className="inline-flex items-center justify-center gap-2 btn-terracotta-pill text-xs sm:text-sm py-3 px-6 font-serif font-bold shadow-md hover:shadow-lg transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Official Question Paper (PDF)</span>
                </a>
              </div>
            )}
          </div>

          {/* 5. BOTTOM NAVIGATION (RETURN TO PAPERS + NEXT QUESTION PAPER) */}
          <div className="bg-[#FAF6EE] p-5 sm:p-6 rounded-3xl border border-[#D5C3B0] shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 min-w-0 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => navigate(backToStageUrl)}
                className="btn-terracotta-outline-pill text-xs py-2.5 px-6 font-serif font-bold cursor-pointer shrink-0 w-full sm:w-auto"
              >
                <span>&larr; {backToStageLabel}</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/resources/pyqs')}
                className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#FFFDF8] border border-[#D5C3B0]/60 hover:border-[#8C3A27] transition-all cursor-pointer text-xs font-serif font-bold text-[#7A6B5D] hover:text-[#8C3A27] shrink-0"
              >
                <span>All PYQ Years</span>
              </button>

              {prevArticle && (
                <button
                  type="button"
                  onClick={() => navigateToResource(prevArticle)}
                  className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#FFFDF8] border border-[#D5C3B0]/60 hover:border-[#8C3A27] transition-all group cursor-pointer text-xs font-serif font-bold text-[#221814] hover:text-[#8C3A27] shrink-0"
                  title={prevArticle.Title || prevArticle.title}
                >
                  <ChevronLeft className="w-4 h-4 text-[#8C3A27] group-hover:-translate-x-0.5 transition-transform shrink-0" />
                  <span>Previous Paper</span>
                </button>
              )}
            </div>

            {nextArticle && (
              <button
                type="button"
                onClick={() => navigateToResource(nextArticle)}
                className="flex items-center justify-end text-right gap-3 p-3 sm:p-3.5 px-5 rounded-2xl bg-[#FFFDF8] border border-[#D5C3B0]/60 hover:border-[#8C3A27] transition-all group cursor-pointer w-full sm:w-auto min-w-0 max-w-full sm:max-w-[320px] shadow-2xs hover:shadow-xs ml-auto"
              >
                <div className="space-y-0.5 min-w-0 overflow-hidden text-right">
                  <span className="text-[10px] font-mono uppercase font-bold text-[#8C3A27] tracking-wider block">
                    NEXT QUESTION PAPER
                  </span>
                  <p className="text-xs sm:text-sm font-serif font-bold text-[#221814] truncate break-words group-hover:text-[#8C3A27] transition-colors">
                    {nextArticle.Title || nextArticle.title}
                  </p>
                </div>
                <ChevronRight className="w-5 h-5 text-[#8C3A27] shrink-0 group-hover:translate-x-1 transition-transform" />
              </button>
            )}
          </div>

        </div>
      </div>
    );
  }

  // 3. FULL EDITORIAL RESOURCE VIEW
  return (
    <div className="min-h-screen bg-[#FFFDF8] text-[#221814] py-12 px-4 sm:px-6 lg:px-8 select-text">
      <div className="max-w-4xl mx-auto space-y-8 animate-fade-in text-left">
        
        {/* 1. STICKY BACK NAVIGATION BAR */}
        <div className="sticky z-20 bg-[#FAF6EE] p-4 sm:p-5 rounded-3xl border border-[#D5C3B0] shadow-sm flex flex-wrap items-center justify-between gap-4" style={{ top: 'var(--site-header-height, 134px)' }}>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(isSyllabus ? '/resources/upsc-syllabus' : '/resources')}
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-serif font-bold text-[#8C3A27] hover:text-[#732D1B] transition-colors cursor-pointer group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              <span>{isSyllabus ? 'Back to UPSC Syllabus' : 'Back to Resources'}</span>
            </button>

            {isSyllabus && (
              <div className="hidden md:flex items-center gap-1.5 text-xs font-serif font-medium text-[#7A6B5D] pl-3 border-l border-[#D5C3B0]/60">
                <span onClick={() => navigate('/resources')} className="hover:text-[#8C3A27] cursor-pointer">Resources</span>
                <span>/</span>
                <span onClick={() => navigate('/resources/upsc-syllabus')} className="hover:text-[#8C3A27] cursor-pointer text-[#8C3A27] font-bold">UPSC Syllabus</span>
              </div>
            )}
          </div>

          {/* Badges: Category tags & Date */}
          <div className="flex items-center gap-2 text-xs">
            {category && (
              <span className="inline-flex items-center gap-1.5 font-mono text-[#8C3A27] font-bold bg-[#8C3A27]/10 px-3 py-1 rounded-md border border-[#8C3A27]/20">
                <Tag className="w-3.5 h-3.5" />
                <span>{category}</span>
              </span>
            )}
            {date && (
              <span className="inline-flex items-center gap-1.5 font-serif text-[#7A6B5D] italic font-semibold">
                <Calendar className="w-3.5 h-3.5 text-[#8C3A27]" />
                <span>{date}</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 font-mono text-[#7A6B5D] font-medium bg-[#140C08]/5 px-2.5 py-0.5 rounded-md hidden sm:inline-flex">
              <Clock className="w-3.5 h-3.5 text-[#C5A059]" />
              <span>{readingTime}</span>
            </span>
          </div>
        </div>

        {/* 2. TITLE: BOLD BURGUNDY (#6C1D18) SERIF HEADLINE */}
        <h1 className="text-[#6C1D18] font-serif text-3xl md:text-5xl font-bold mb-6 pb-6 border-b border-[#D5C3B0]/60 leading-tight tracking-tight">
          {title}
        </h1>

        {/* 3. HERO BANNER IMAGE */}
        {bannerImage && (
          <div className="w-full overflow-hidden rounded-3xl border border-[#D5C3B0] shadow-xl max-h-[480px] bg-black/5">
            <img 
              src={bannerImage} 
              alt={title} 
              loading="lazy"
              referrerPolicy="no-referrer"
              className="w-full h-auto object-cover max-h-[480px] mx-auto block"
              onError={(e) => {
                const secondary = getSecondaryImageUrl(rawBanner);
                if (secondary && e.target.src !== secondary) {
                  e.target.src = secondary;
                } else {
                  e.target.onerror = null;
                  e.target.style.display = 'none';
                }
              }}
            />
          </div>
        )}

        {/* 4. SUMMARY HIGHLIGHT CONTAINER */}
        {shortSummary && (
          <div className="p-5 sm:p-6 rounded-2xl bg-[#F4ECE1] border-l-4 border-[#8C3A27] text-[#3D3028] font-serif italic text-base sm:text-lg leading-relaxed shadow-2xs">
            {shortSummary}
          </div>
        )}

        {/* 5. FULL ARTICLE CONTENT CONTAINER WITH PROSE & UNCONSTRAINED SPACING */}
        {fullContentHtml ? (
          <div 
            className="doc-article-content editorial-article-body prose prose-stone max-w-none text-stone-800 text-base md:text-lg leading-relaxed font-sans select-text my-8 [&_h1]:text-2xl sm:[&_h1]:text-3xl [&_h1]:font-bold [&_h1]:font-serif [&_h1]:text-[#6C1D18] [&_h1]:mt-8 [&_h1]:mb-4 [&_h1]:border-b [&_h1]:border-[#D5C3B0]/60 [&_h1]:pb-2 [&_h2]:text-xl sm:[&_h2]:text-2xl [&_h2]:font-bold [&_h2]:font-serif [&_h2]:text-[#6C1D18] [&_h2]:mt-7 [&_h2]:mb-3 [&_h2]:border-b [&_h2]:border-[#D5C3B0]/40 [&_h2]:pb-1.5 [&_h3]:text-lg sm:[&_h3]:text-xl [&_h3]:font-bold [&_h3]:font-serif [&_h3]:text-[#8B261E] [&_h3]:mt-6 [&_h3]:mb-2 [&_p]:mb-5 [&_p]:leading-relaxed [&_p]:text-[#2C221E] [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_ul]:mb-5 [&_ul]:text-[#3D3028] [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2 [&_ol]:mb-5 [&_ol]:text-[#3D3028] [&_li]:leading-relaxed [&_strong]:font-bold [&_strong]:text-[#140C08] [&_b]:font-bold [&_b]:text-[#140C08] [&_blockquote]:border-l-4 [&_blockquote]:border-[#8C3A27] [&_blockquote]:pl-5 [&_blockquote]:italic [&_blockquote]:text-[#5C4028] [&_blockquote]:my-6 [&_blockquote]:bg-[#8C3A27]/5 [&_blockquote]:py-3 [&_blockquote]:pr-4 [&_blockquote]:rounded-r-xl [&_img]:rounded-2xl [&_img]:shadow-lg [&_img]:mx-auto [&_img]:my-6 [&_img]:max-h-[500px] [&_img]:object-contain [&_img]:block [&_img]:border [&_img]:border-[#D5C3B0]/40 [&_table]:w-full [&_table]:border-collapse [&_table]:my-6 [&_table]:rounded-xl [&_table]:overflow-hidden [&_td]:border [&_td]:border-[#D5C3B0] [&_td]:p-3 [&_td]:text-sm [&_th]:border [&_th]:border-[#D5C3B0] [&_th]:p-3 [&_th]:bg-[#FAF6EE] [&_th]:font-bold [&_th]:text-[#6C1D18] [&_th]:text-sm [&_a]:text-[#8C3A27] hover:[&_a]:text-[#6C1D18] [&_a]:underline [&_a]:underline-offset-2"
            dangerouslySetInnerHTML={{ __html: fullContentHtml }} 
            onClick={handleContentClick}
          />
        ) : isDetailLoading ? (
          <div className="py-8 space-y-4 animate-pulse">
            <div className="h-4 w-full bg-[#D5C3B0]/20 rounded"></div>
            <div className="h-4 w-11/12 bg-[#D5C3B0]/20 rounded"></div>
            <div className="h-4 w-4/5 bg-[#D5C3B0]/20 rounded"></div>
            <div className="h-48 w-full bg-[#D5C3B0]/15 rounded-2xl my-6"></div>
            <div className="h-4 w-full bg-[#D5C3B0]/20 rounded"></div>
            <div className="h-4 w-5/6 bg-[#D5C3B0]/20 rounded"></div>
          </div>
        ) : (
          <div className="py-12 text-center space-y-3 bg-[#FAF6EE] p-8 rounded-3xl border border-[#D5C3B0]">
            <ShieldAlert className="w-10 h-10 text-[#8C3A27] mx-auto opacity-80" />
            <h3 className="font-serif-header text-xl font-bold text-[#221814]">
              Resource Content Briefing Finalizing
            </h3>
            <p className="text-xs sm:text-sm font-serif italic text-[#5C4028] font-semibold">
              The full analytical briefing for this study resource is being finalized by our faculty.
            </p>
          </div>
        )}

        {/* 6. BOTTOM NAVIGATION (ALL RESOURCES + READ NEXT) */}
        <div className="bg-[#FAF6EE] p-5 sm:p-6 rounded-3xl border border-[#D5C3B0] shadow-sm flex flex-wrap items-center justify-between gap-4">
          
          {/* Left: Return Buttons */}
          <div className="flex flex-wrap items-center gap-3 min-w-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => navigate(isSyllabus ? '/resources/upsc-syllabus' : '/resources')}
              className="btn-terracotta-outline-pill text-xs py-2.5 px-6 font-serif font-bold cursor-pointer shrink-0 w-full sm:w-auto"
            >
              <span>{isSyllabus ? '← UPSC Syllabus Directory' : '← All Study Resources'}</span>
            </button>

            {isSyllabus && (
              <button
                type="button"
                onClick={() => navigate('/resources')}
                className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#FFFDF8] border border-[#D5C3B0]/60 hover:border-[#8C3A27] transition-all cursor-pointer text-xs font-serif font-bold text-[#7A6B5D] hover:text-[#8C3A27] shrink-0"
              >
                <span>All Resources</span>
              </button>
            )}

            {prevArticle && (
              <button
                type="button"
                onClick={() => navigateToResource(prevArticle)}
                className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#FFFDF8] border border-[#D5C3B0]/60 hover:border-[#8C3A27] transition-all group cursor-pointer text-xs font-serif font-bold text-[#221814] hover:text-[#8C3A27] shrink-0"
                title={prevArticle?.Title || prevArticle?.title || 'Previous Resource'}
              >
                <ChevronLeft className="w-4 h-4 text-[#8C3A27] group-hover:-translate-x-0.5 transition-transform shrink-0" />
                <span>Previous</span>
              </button>
            )}
          </div>

          {/* Right: READ NEXT Card */}
          {nextArticle && (
            <button
              type="button"
              onClick={() => navigateToResource(nextArticle)}
              className="flex items-center justify-end text-right gap-3 p-3 sm:p-3.5 px-5 rounded-2xl bg-[#FFFDF8] border border-[#D5C3B0]/60 hover:border-[#8C3A27] transition-all group cursor-pointer w-full sm:w-auto min-w-0 max-w-full sm:max-w-[320px] shadow-2xs hover:shadow-xs ml-auto"
            >
              <div className="space-y-0.5 min-w-0 overflow-hidden text-right">
                <span className="text-[10px] font-mono uppercase font-bold text-[#8C3A27] tracking-wider block">
                  READ NEXT
                </span>
                <p className="text-xs sm:text-sm font-serif font-bold text-[#221814] truncate break-words group-hover:text-[#8C3A27] transition-colors">
                  {nextArticle?.Title || nextArticle?.title || 'Next Resource'}
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-[#8C3A27] shrink-0 group-hover:translate-x-1 transition-transform" />
            </button>
          )}

        </div>

      </div>
    </div>
  );
}
