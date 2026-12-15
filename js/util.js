/* 공용 헬퍼 — 다른 스크립트보다 먼저 로드됩니다. */

/** 사용자가 '동작 줄이기'를 켰는지 */
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;

/** document.getElementById 단축 */
const $ = id => document.getElementById(id);
