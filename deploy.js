const readline = require("readline");
const { execSync } = require("child_process");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const ask = (question) => new Promise((resolve) => rl.question(question, resolve));

const run = (cmd, allowFail = false) => {
  try {
    execSync(cmd, { stdio: "inherit" });
  } catch (err) {
    if (!allowFail) process.exit(1);
  }
};

(async () => {
  // 1. Prompt for version bump type
  const rawBump = (await ask("Version bump (patch / minor / major) [patch]: ")).trim().toLowerCase();
  const bump = rawBump || "patch";

  if (!["patch", "minor", "major"].includes(bump)) {
    console.error("Invalid choice. Please enter patch, minor, or major.");
    rl.close();
    process.exit(1);
  }

  // 2. Prompt for commit message
  const defaultMsg = `Deploy ${bump}`;
  const rawMsg = (await ask(`Commit message [${defaultMsg}]: `)).trim();
  const msg = rawMsg || defaultMsg;
  rl.close();

  // 3. Stage & commit source changes on 'main' BEFORE npm version
  run("git add .");
  run(`git commit -m ${JSON.stringify(msg)}`, true);

  // 4. Bump package.json version and create a git tag (e.g., v0.0.2)
  run(`npm version ${bump}`);

  // 5. Push 'main' and the new version tag
  run("git push --follow-tags");

  // 6. Build production bundle into gh-pages/dist/
  run("npm run build");

  // 7. Commit and push compiled files in the 'gh-pages' worktree
  run("git -C gh-pages add .");
  run(`git -C gh-pages commit -m ${JSON.stringify(msg)}`, true);
  run("git -C gh-pages push");

  console.log(`\nSuccessfully deployed (${bump})!`);
})();
