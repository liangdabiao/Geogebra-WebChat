// 回归测试:src/geogebra.ts 的 SCRIPT_COMMAND 正则。
// 用法: node scripts/test-script-command.mjs
//
// 背景:GeoGebra 的 evalCommand 对样式/脚本命令(SetColor、SetLineStyle、ShowLabel…)返回 false,
// 但副作用完全生效。控制器靠这个正则把"返回 false"识别为正常。
// 旧写法在前缀后用了 \b —— SetColor / ShowLabel / ZoomIn 的前缀后紧跟字母,没有单词边界,
// 导致所有样式命令都被判成"失败"回灌给模型,模型反复重发样式命令。
// 改动 src/geogebra.ts 的 SCRIPT_COMMAND 时必须同步这里。
import fs from "node:fs";

const src = fs.readFileSync(new URL("../src/geogebra.ts", import.meta.url), "utf8");
const m = src.match(/const SCRIPT_COMMAND =\s*\n\s*(\/.*\/i);/);
if (!m) {
  console.log("泄漏=[] 误杀=[]\nFAIL: 在 src/geogebra.ts 里找不到 SCRIPT_COMMAND");
  process.exit(1);
}
const re = new RegExp(m[1].slice(1, -2), "i");

/** 应当被识别为脚本/样式命令(返回 false 属正常) */
const SHOULD_MATCH = [
  'SetColor(s1,"#FF0000")',
  "SetLineStyle(f, 1)",
  "SetLabelMode(A,1)",
  "ShowLabel(A,false)",
  "SetFilling(t1,0.25)",
  "SetVisibleInView(l,1,false)",
  "ZoomIn(1,2,3,4)",
  "ZoomIn(-7, -1.5, 6, 6)",
  "Delete(angM)",
  "Pan(1,2)",
  "Rename(A,B)",
  "StartAnimation(A)",
  'SetPerspective("AG")',
  "ShowAxes(false)",
  'setcolor(s1,"red")',
  "CenterView",
  "Zoom",
];

/** 普通构造命令,绝不能被误判 */
const SHOULD_NOT_MATCH = [
  "Setting = 3",
  "Setpoint = (1,2)",
  "A=(0,0)",
  "Segment(A,B)",
  "sPQ=Segment(P,Q)",
  "s1=Segment(M,O)",
  "Alpha=Angle(P,M,O)",
  "Delete = 5",
  "Zoom = 2",
  "SetColorful = 1",
];

const 漏判 = SHOULD_MATCH.filter((c) => !re.test(c));
const 误判 = SHOULD_NOT_MATCH.filter((c) => re.test(c));
console.log("漏判=" + JSON.stringify(漏判) + " 误判=" + JSON.stringify(误判));
if (漏判.length || 误判.length) {
  console.log(`FAIL: ${SHOULD_MATCH.length + SHOULD_NOT_MATCH.length - 漏判.length - 误判.length}/${SHOULD_MATCH.length + SHOULD_NOT_MATCH.length} passed`);
  process.exit(1);
}
console.log(`全部通过 ${SHOULD_MATCH.length + SHOULD_NOT_MATCH.length}/${SHOULD_MATCH.length + SHOULD_NOT_MATCH.length}`);
