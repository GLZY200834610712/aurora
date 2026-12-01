import { cooldown } from "@injected/chaoxing/runtime.js";
import { wait, sleep, assert } from "@injected/utils/async.js";
import { fillEditor } from "./editor.js";
import { classifyQuestion } from "./extract.js";
import { QuestionType } from "./types.js";

/**
 * 平台在“保存答案”的请求进行中会直接忽略新的保存操作（window.submitOnce）。
 * 选项点击本身就是一次保存，所以每次点击前后都要等锁释放，否则会出现
 * “页面看着已经选中、提交后却没有答案”的情况。
 */
const SAVE_LOCK_TIMEOUT_MS = 8_000;
const CLICK_SETTLE_MS = 120;

/** 单元测试会把间隔设为 0：既不需要等待真实平台，也不会卡住假定时器。 */
const settleDelay = () => {
  const override = /** @type {{__UXS_FILL_SETTLE_MS__?: number}} */ (globalThis)
    .__UXS_FILL_SETTLE_MS__;
  return typeof override === "number" ? override : CLICK_SETTLE_MS;
};

const settle = async () => {
  const delay = settleDelay();
  if (delay > 0) await sleep(delay);
};

/** @param {Element} node */
const answerField = (node) =>
  /** @type {HTMLInputElement|null} */ (
    node.querySelector('input[id^="answer"]')
  );

/** @param {Element} node */
const storedAnswer = (node) => String(answerField(node)?.value ?? "").trim();

/** @param {Element} node */
const waitForSaveLock = async (node) => {
  const page = /** @type {Window & {submitOnce?: boolean}} */ (
    node.ownerDocument?.defaultView ?? window
  );
  try {
    await wait.until(() => !page.submitOnce, SAVE_LOCK_TIMEOUT_MS);
  } catch {
    // 超时后照常点击；随后的回读会暴露没有写入的情况。
  }
};

/**
 * 点击一次选项并回读隐藏域；未写入就重试，最多三次。
 * @param {Element} node
 * @param {HTMLElement} option
 * @param {(value: string) => boolean} verify
 * @returns {Promise<boolean>}
 */
const clickVerified = async (node, option, verify, mark = "check_answer") => {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await waitForSaveLock(node);
    option.click();
    await settle();
    await waitForSaveLock(node);
    const stored = storedAnswer(node);
    if (verify(stored)) return true;
    // 平台未维护隐藏域时（或尚未写完）以选中标记为准；隐藏域有值但与目标不符才重试。
    if (option.classList.contains(mark) && !stored) return true;
    if (option.classList.contains(mark) && verify(stored)) return true;
    await settle();
  }
  return false;
};

/**
 * 只取消与目标答案冲突的旧选择，避免重跑时把已保存的答案清空。
 * @param {Element} node
 * @param {string} selector
 * @param {(option: Element) => boolean} keep
 */
const clearConflicts = (node, selector, keep) => {
  const selectedList = /** @type {NodeListOf<HTMLSpanElement>} */ (
    node.querySelectorAll(selector)
  );
  for (const element of selectedList) {
    if (!keep(element)) element.click();
  }
};

/**
 * @param {Element} quizDiv
 * @param {string} content
 * @param {string} selector
 * @param {string} attribute
 */
const fillSingle = async (quizDiv, content, selector, attribute) => {
  const rawContent = String(content).trim();
  assert(rawContent, "单选题 AI 返回答案为空，拒绝提交");

  const opt = /** @type {HTMLSpanElement|null} */ (
    quizDiv.querySelector(`${selector}[${attribute}="${rawContent}"]`)
  );
  assert(opt, `单选题未找到对应选项 [${rawContent}]，拒绝提交`);

  clearConflicts(
    quizDiv,
    ".stem_answer span.check_answer",
    (selected) => selected.getAttribute(attribute) === rawContent,
  );
  const ok = await clickVerified(
    quizDiv,
    opt,
    (value) => value === rawContent,
    "check_answer",
  );
  if (!ok) console.warn(`单选题 [${rawContent}] 未写入平台答案，请人工确认`);
};

/**
 * @param {Element} quizDiv
 * @param {string} content
 * @param {string} selector
 */
const fillMulti = async (quizDiv, content, selector) => {
  const ansArr = String(content).match(/[A-Z0-9]/gi);
  assert(
    ansArr?.length,
    `多选题 AI 答案无法解析为有效选项 [${content}]，拒绝提交`,
  );
  const target = [...new Set(ansArr.map((ch) => ch.toUpperCase()))];

  const options = target.map((ch) => {
    const option = /** @type {HTMLSpanElement|null} */ (
      quizDiv.querySelector(`${selector}[data="${ch}"]`)
    );
    assert(option, `多选题未找到选项 [${ch}]，拒绝提交`);
    return option;
  });

  // 与平台一致：先清空该题已有选择，再逐个点亮；每次点击后等保存锁释放。
  clearConflicts(quizDiv, ".stem_answer span.check_answer_dx", () => false);
  for (const option of options) {
    await waitForSaveLock(quizDiv);
    option.click();
    await settle();
  }
  await waitForSaveLock(quizDiv);

  const stored = storedAnswer(quizDiv);
  if (!target.every((ch) => stored.includes(ch))) {
    console.warn(`多选题 [${target.join("")}] 未完整写入平台答案，请人工确认`);
  }
};

/**
 * @param {Element} quizDiv
 * @param {string} content
 * @param {string} selector
 */
const fillJudge = async (quizDiv, content, selector) => {
  const trimmed = String(content).trim();
  assert(trimmed, "判断题 AI 返回答案为空，拒绝提交");
  // 提取时按页面顺序给判断选项编号 A/B，填写时使用同一顺序。
  const labels = /** @type {NodeListOf<HTMLSpanElement>} */ (
    quizDiv.querySelectorAll(selector)
  );
  const index = trimmed.toUpperCase() === "A" ? 0 : 1;
  const opt = labels[index];
  assert(opt, `判断题未找到对应选项 [${trimmed}]，拒绝提交`);

  const expected = String(opt.getAttribute("data") ?? "");
  clearConflicts(
    quizDiv,
    ".stem_answer span.check_answer",
    (selected) => selected === opt,
  );
  const ok = await clickVerified(
    quizDiv,
    opt,
    (value) => !expected || value === expected,
    "check_answer",
  );
  if (!ok) console.warn(`判断题 [${trimmed}] 未写入平台答案，请人工确认`);
};

/**
 * @param {HTMLInputElement | HTMLTextAreaElement} input
 * @param {string} text
 * @param {import("./folio.js").FillingSelectors["textSave"]} save
 */
const setTextContent = async (input, text, save) => {
  if (input.tagName === "TEXTAREA") {
    await fillEditor(/** @type {HTMLTextAreaElement} */ (input), text, save);
  } else {
    input.value = text;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }
};

/**
 * @param {Element} quizDiv
 * @param {string} content
 * @param {string} selector
 * @param {import("./folio.js").FillingSelectors["textSave"]} save
 */
const fillCompletion = async (quizDiv, content, selector, save) => {
  const ansArr = String(content)
    .split(";")
    .map((s) => s.trim());
  const inputs = /** @type {(HTMLInputElement | HTMLTextAreaElement)[]} */ (
    await wait.elements(null, selector, quizDiv)
  );
  assert(
    ansArr.length === inputs.length && ansArr.every(Boolean),
    `填空题需要 ${inputs.length} 个非空答案，收到 ${ansArr.length} 项，拒绝填写`,
  );
  for (const [index, input] of inputs.entries()) {
    await setTextContent(input, ansArr[index], save);
  }
};

/**
 * @param {Element} quizDiv
 * @param {string} content
 * @param {string} selector
 * @param {import("./folio.js").FillingSelectors["textSave"]} save
 */
const fillShort = async (quizDiv, content, selector, save) => {
  const val = String(content).trim();
  assert(val, "简答题 AI 返回答案为空，拒绝提交");
  const input = /** @type {HTMLInputElement | HTMLTextAreaElement} */ (
    await wait.element(null, selector, quizDiv)
  );
  await setTextContent(input, val, save);
};

/**
 * 按题型填写答案；每次点击都等待平台保存锁并回读隐藏域。
 * @param {Element} node 当前题目容器。
 * @param {string} content 模型返回的答案。
 * @param {import("./folio.js").FillingSelectors} selectors 页面选择器。
 * @returns {Promise<void>}
 */
export const fillAnswer = async (node, content, selectors) => {
  await cooldown();
  const kind = classifyQuestion(
    selectors.kindName ?? node.querySelector(selectors.kind).textContent,
  );
  switch (kind) {
    case QuestionType.SingleChoice:
      return fillSingle(
        node,
        content,
        selectors.choice.single,
        selectors.choice.attribute,
      );
    case QuestionType.MultipleChoice:
      return fillMulti(node, content, selectors.choice.multiple);
    case QuestionType.Judgment:
      return fillJudge(node, content, selectors.choice.single);
    case QuestionType.Completion:
      return fillCompletion(
        node,
        content,
        selectors.textInputs,
        selectors.textSave,
      );
    case QuestionType.ShortAnswer:
    case QuestionType.Translation:
      return fillShort(node, content, selectors.textInputs, selectors.textSave);
    default:
      throw new Error(`未支持的题目类型: ${kind}`);
  }
};
