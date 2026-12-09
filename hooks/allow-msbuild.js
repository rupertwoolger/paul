#!/usr/bin/env node
/**
 * PreToolUse hook: auto-approve Visual Studio builds of allowlisted solutions.
 *
 * Reads the hook payload on stdin and prints an "allow" decision ONLY when every
 * check below passes. Any doubt at all and it prints nothing, which leaves the
 * normal permission prompt in place. It never denies - it can only remove
 * friction, never block work or approve something it does not recognise.
 *
 * Config: allow-msbuild.config.json beside this file, re-read on every run.
 */
const fs = require("fs");
const path = require("path");

/** Pipe targets that only read or shape output. Anything else means we do not understand the command. */
const SAFE_PIPE_TARGETS = new Set([
  "select-string",
  "select-object",
  "sort-object",
  "measure-object",
  "where-object",
  "foreach-object",
  "group-object",
  "out-string",
  "out-host",
  "out-default",
  "format-table",
  "format-list",
  "get-unique",
  "%",
  "?"
]);

/** Constructs that mutate state, fetch, or execute. Any one of these is disqualifying. */
const BLOCKED = [
  /\bRemove-Item\b/i,
  /\bClear-Content\b/i,
  /\bSet-Content\b/i,
  /\bAdd-Content\b/i,
  /\bOut-File\b/i,
  /\bTee-Object\b/i,
  /\bNew-Item\b/i,
  /\bMove-Item\b/i,
  /\bCopy-Item\b/i,
  /\bRename-Item\b/i,
  /\bSet-ItemProperty\b/i,
  /\bNew-ItemProperty\b/i,
  /\bInvoke-Expression\b/i,
  /\biex\b/i,
  /\bInvoke-WebRequest\b/i,
  /\bInvoke-RestMethod\b/i,
  /\biwr\b/i,
  /\bcurl\b/i,
  /\bwget\b/i,
  /\bStart-Process\b/i,
  /\bStart-Job\b/i,
  /\bStop-Process\b/i,
  /\bSet-Location\b/i,
  /\brm\b/i,
  /\bdel\b/i,
  /\brmdir\b/i,
  /\bmkdir\b/i,
  /\bgit\s+(push|reset|checkout|clean|rebase|merge|commit|restore)\b/i,
  /\bnpm\b/i,
  /\bnpx\b/i,
  /\bdotnet\b/i,
  /\bReg(istry)?\s+(add|delete)\b/i,
  /`/ // backtick escapes - too easy to smuggle something past the other checks
];

function loadConfig() {
  const file = path.join(__dirname, "allow-msbuild.config.json");
  const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
  return {
    msbuildPaths: (parsed.msbuildPaths || []).map((p) => p.toLowerCase()),
    allowedProjectPatterns: (parsed.allowedProjectPatterns || []).map((p) => p.toLowerCase()),
    logGrepPaths: (parsed.logGrepPaths || []).map((p) => p.toLowerCase())
  };
}

function allow(reason) {
  process.stdout.write(
    JSON.stringify({
      suppressOutput: true,
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "allow",
        permissionDecisionReason: reason
      }
    })
  );
}

/** Quoted string literals, single or double quoted. */
function quotedLiterals(command) {
  const out = [];
  const re = /"([^"]*)"|'([^']*)'/g;
  let m;
  while ((m = re.exec(command)) !== null) {
    out.push(m[1] !== undefined ? m[1] : m[2]);
  }
  return out;
}

/** Targets of the call operator, e.g. & "C:\...\MSBuild.exe". Literal quoted paths only. */
function callTargets(command) {
  const out = [];
  const re = /&\s*(?:"([^"]+)"|'([^']+)')/g;
  let m;
  while ((m = re.exec(command)) !== null) {
    out.push(m[1] !== undefined ? m[1] : m[2]);
  }
  return out;
}

function pipeTargets(command) {
  const out = [];
  const re = /\|\s*([A-Za-z%?][\w-]*)/g;
  let m;
  while ((m = re.exec(command)) !== null) {
    out.push(m[1].toLowerCase());
  }
  return out;
}

/**
 * Blanks the *contents* of string literals while keeping the quotes and overall length.
 *
 * Without this, a grep pattern such as "error BC|Build FAILED" reads as a pipeline into a
 * cmdlet named Build, and a perfectly ordinary build gets rejected. Text inside a literal is
 * data, not something PowerShell executes, so hiding it from the operator scans is correct -
 * and Invoke-Expression, the one thing that would turn data back into code, is blocked outright.
 */
function maskStringLiterals(command) {
  return command.replace(/"([^"]*)"|'([^']*)'/g, (match) => {
    const quote = match[0];
    return quote + " ".repeat(Math.max(0, match.length - 2)) + quote;
  });
}

/** Removes redirections that only merge or discard streams, so a real file redirect still stands out. */
function stripSafeRedirects(command) {
  return command
    .replace(/\d?>&\d/g, " ")
    .replace(/\d?>\s*\$null/gi, " ")
    .replace(/\|\s*Out-Null/gi, " ");
}

function isBuildCommand(command, config) {
  const targets = callTargets(command);
  if (targets.length === 0) {
    return false;
  }

  // Every invoked executable must be an allowlisted MSBuild. A variable such as
  // `& $msbuild` yields no literal and therefore never matches - deliberately.
  for (const target of targets) {
    if (!config.msbuildPaths.includes(target.toLowerCase())) {
      return false;
    }
  }

  // Every project/solution referenced must be allowlisted, and there must be at least one.
  const projects = quotedLiterals(command).filter((v) => /\.(sln|vbproj|csproj|fsproj|proj)$/i.test(v.trim()));
  if (projects.length === 0) {
    return false;
  }

  for (const project of projects) {
    const lowered = project.toLowerCase();
    if (!config.allowedProjectPatterns.some((pattern) => lowered.includes(pattern))) {
      return false;
    }
  }

  return true;
}

/** Read-only grep of an allowlisted build log, so re-checking errors needs no rebuild. */
function isLogRead(command, config) {
  if (!/^\s*(?:\$\w+\s*=\s*)?(?:Get-Content|Select-String)\b/i.test(command.trim())) {
    return false;
  }

  if (callTargets(command).length > 0) {
    return false;
  }

  const literals = quotedLiterals(command).map((v) => v.toLowerCase());
  return literals.some((literal) => config.logGrepPaths.some((logPath) => literal.includes(logPath)));
}

/**
 * The statement shapes a build+inspect command is built from. A statement matching none of these
 * is something we do not understand and must not wave through.
 *
 * A leading `$x =` assignment is stripped before this is applied, so `$out = & "msbuild" ...` is
 * judged on its right-hand side rather than approved merely for starting with a variable - which
 * is what stops `$x = C:\payload.exe` from hiding an executable behind an assignment.
 */
const SAFE_STATEMENT_START = new RegExp(
  "^(?:" +
    "[|(){}]" + // a pipe, block, or sub-expression continuation
    "|['\"]" + // a (masked) string literal, e.g. "EXITCODE=$LASTEXITCODE"
    "|\\$" + // a variable reference, e.g. $out | Select-Object
    "|&\\s*['\"]" + // the call operator with a quoted (literal) target
    "|(?:if|elseif|else|foreach|for|while|do|try|catch|finally|switch|return|break|continue|param|function)\\b" +
    "|(?:Select-String|Select-Object|Sort-Object|Where-Object|ForEach-Object|Measure-Object|Group-Object" +
    "|Get-Content|Get-Unique|Get-ChildItem|Out-String|Out-Host|Out-Default|Out-Null|Format-Table|Format-List" +
    "|Write-Host|Write-Output|Write-Error|echo)\\b" +
    "|[%?]" + // the ForEach-Object / Where-Object aliases
    ")",
  "i"
);

/**
 * True when every statement in the (masked) command is a shape we recognise.
 *
 * Splitting is on the masked scan, so a `;` inside a quoted /flp:LogFile=...;Verbosity=... has
 * already become a space and does not start a new statement. The call operator is protected before
 * splitting so a chain/background `&` can be split on without cutting `& "path"` in two.
 */
function everyStatementRecognised(scan) {
  const CALL = "\u0001";
  const protectedScan = scan.replace(/&(\s*['"])/g, CALL + "$1");

  for (const piece of protectedScan.split(/&&|\|\||[;&\r\n]/)) {
    const statement = piece
      .split(CALL)
      .join("&")
      .replace(/^\s*\$\w+\s*=\s*/, "")
      .trim();

    if (statement !== "" && !SAFE_STATEMENT_START.test(statement)) {
      return false;
    }
  }

  return true;
}

function main(raw) {
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return;
  }

  const toolName = payload.tool_name;
  if (toolName !== "PowerShell" && toolName !== "Bash") {
    return;
  }

  const command = payload.tool_input && payload.tool_input.command;
  if (typeof command !== "string" || !command.trim()) {
    return;
  }

  let config;
  try {
    config = loadConfig();
  } catch {
    return; // A broken or missing config must never auto-approve anything.
  }

  // Operator scans run against masked text so quoted data cannot be mistaken for syntax.
  // Structure checks run against the raw command, where the literals still carry their values.
  const scan = stripSafeRedirects(maskStringLiterals(command));

  // Every statement must be a shape we recognise. Without this, a bare executable chained after an
  // allowlisted build - `& "msbuild" "proj" /t:Build; C:\tools\payload.exe` - rides along: it is
  // not a call target, matches no blocked cmdlet, and has no pipe or redirect, so every other
  // check waves it through.
  if (!everyStatementRecognised(scan)) {
    return;
  }

  // A surviving > is a redirect to a real file, not part of a build we recognise.
  if (/>/.test(scan)) {
    return;
  }

  for (const pattern of BLOCKED) {
    if (pattern.test(scan)) {
      return;
    }
  }

  for (const target of pipeTargets(scan)) {
    if (!SAFE_PIPE_TARGETS.has(target)) {
      return;
    }
  }

  if (isBuildCommand(command, config)) {
    allow("Visual Studio build of an allowlisted solution (allow-msbuild hook).");
    return;
  }

  if (isLogRead(command, config)) {
    allow("Read-only grep of an allowlisted build log (allow-msbuild hook).");
  }
}

let input = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => (input += chunk));
process.stdin.on("end", () => main(input));
