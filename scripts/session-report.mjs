#!/usr/bin/env node
/**
 * Development evidence helper: turn a DSH v4 session log (zstd-compressed or
 * plain JSONL) into a readable transcript. Read-only; writes only to stdout or
 * the optional --out file, never back into DSH storage.
 *
 * Usage:
 *   node scripts/session-report.mjs <session.v4.jsonl.zstd> [--out file.md] [--tool-full]
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { zstdDecompressSync } from 'node:zlib'

const args = process.argv.slice(2)
const file = args.find((a) => !a.startsWith('--'))
if (!file) {
  console.error('usage: node scripts/session-report.mjs <session-log> [--out file.md] [--tool-full]')
  process.exit(2)
}
const outAt = args.indexOf('--out')
const outFile = outAt >= 0 ? args[outAt + 1] : null
const toolFull = args.includes('--tool-full')

let raw
try {
  raw = readFileSync(file)
} catch (error) {
  console.error(`cannot read session log: ${error.message}`)
  process.exit(2)
}
let text
if (raw.length >= 4 && raw[0] === 0x28 && raw[1] === 0xb5 && raw[2] === 0x2f && raw[3] === 0xfd) {
  text = zstdDecompressSync(raw).toString('utf8')
} else {
  text = raw.toString('utf8')
}
const records = text.split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line))
const meta = records.find((r) => r.type === 'session')
const lines = []
const say = (s = '') => lines.push(s)
const clip = (s, n) => (s.length > n ? s.slice(0, n) + ` …[${s.length - n} chars cut]` : s)

function messageText(message) {
  return (message?.content || [])
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('')
}

say(`# DSH session transcript`)
say()
say(`- Session: \`${meta?.id || 'unknown'}\``)
say(`- Created: \`${meta?.createdAt ? new Date(meta.createdAt).toISOString() : 'unknown'}\``)
say(`- Agent preset: \`${meta?.agentPreset || 'unknown'}\``)
say(`- Log: \`${file}\``)
say()

let systemIndex = 0
let userCount = 0
let assistantCount = 0
let skillCalls = 0
let skillErrors = 0
for (const record of records) {
  const data = record.data || {}
  if (record.type === 'session/title' && data.title) {
    say(`> Session title: **${data.title}**`)
    say()
    continue
  }
  if (record.type === 'system/message') {
    systemIndex += 1
    const t = messageText(data.message)
    const flags = [
      t.includes('你是 DeepSeek Harness 中的“学习伴侣”') ? '教学人格=有' : '教学人格=无',
      t.includes('当前的讲解风格是「自然引导」') ? '自然引导' : '',
      t.includes('当前的讲解风格是「简明直接」') ? '简明直接' : '',
      t.includes('当前的讲解风格是「严格循序」') ? '严格循序' : '',
      t.includes('教学指引已停用') ? '停用通知=有' : '',
      t.includes('`teaching-companion`') ? 'Skill提及=有' : '',
      t.includes('<available_skills>') && t.includes('`teaching-companion`') ? '目录含Skill=是' : '',
    ].filter(Boolean)
    say(`## [seq ${record.seq}] 系统消息 / system（${t.length} 字）`)
    say()
    say(flags.length ? `- 检查：${flags.join('；')}` : '- 检查：未发现教学人格标记')
    if (t.includes('<available_skills>')) {
      const names = [...t.matchAll(/^- `([^`]+)`: /gm)].map((m) => m[1])
      if (names.length) say(`- 可用技能目录：${names.map((n) => `\`${n}\``).join('、')}`)
    }
    say()
    continue
  }
  if (record.type === 'user/message') {
    // Actual user turns only: DSH reminders and skill catalogs are role=user too.
    const source = data.source?.kind
    const t = messageText(data)
    if (t.includes('<available_skills>')) {
      const names = [...t.matchAll(/^- `([^`]+)`:/gm)].map((m) => m[1])
      say(`> [seq ${record.seq}] 技能目录（skill-catalog）包含：${names.map((n) => `\`${n}\``).join('、')}`)
      say()
      continue
    }
    if (source !== 'user' || t.startsWith('<system-reminder>')) continue
    userCount += 1
    say(`## [seq ${record.seq}] 学生 / user`)
    say()
    say(t)
    say()
    continue
  }
  if (record.type === 'assistant/message') {
    const message = data.message
    const t = messageText(message).trim()
    const calls = (message.content || []).filter((b) => b.type === 'tool-call')
    if (!t && calls.length === 0) continue
    if (t) {
      assistantCount += 1
      say(`## [seq ${record.seq}] 学习伴侣 / assistant（turn ${data.turn}，step ${data.step}）`)
      say()
      say(t)
      say()
    }
    for (const call of calls) {
      if (call.name === 'skill') skillCalls += 1
      say(`> [seq ${record.seq}] 工具调用：\`${call.name}\` ${clip(call.arguments || '', 400)}`)
    }
    if (calls.length) say()
    continue
  }
  if (record.type === 'tool/result') {
    const message = data.message || {}
    const t = messageText(message)
    const isError = message.isError === true || /^Error:/.test(t)
    if (isError) {
      const name = records.find((r) => r.type === 'tool/call' && r.data?.callId === message.toolCallId)?.data?.name
      if (name === 'skill') skillErrors += 1
      say(`> 工具结果${name ? `（${name}）` : ''}：⚠️ ${clip(t, 500)}`)
      say()
    } else if (message.source?.kind === 'tool' && t.includes('<skill_content')) {
      say(`> 工具结果：已成功加载 Skill 正文（${t.length} 字，显示前 120 字）`)
      say(`> \`${clip(t, 120).replace(/\n/g, ' ')}\``)
      say()
    } else if (toolFull && t && !t.includes('<available_skills>')) {
      say(`> 工具结果：${clip(t, 500)}`)
      say()
    }
    continue
  }
}

say('---')
say()
say(`统计：学生发言 ${userCount} 条；助手正文 ${assistantCount} 条；skill 工具调用 ${skillCalls} 次；skill 错误 ${skillErrors} 次；系统消息 ${systemIndex} 条。`)
const output = lines.join('\n')
if (outFile) {
  writeFileSync(outFile, output, 'utf8')
  console.log(`written ${outFile} (${output.length} chars)`)
} else {
  console.log(output)
}
