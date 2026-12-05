import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const label = "local.hunttrack.discovery";
const domain = "gui/" + process.getuid?.();
const service = domain + "/" + label;
const agent = join(homedir(), "Library", "LaunchAgents", label + ".plist");
const logDir = join(homedir(), "Library", "Logs", "HuntTrack");
const launchctl = (args: string[], quiet = false) =>
  execFileSync("/bin/launchctl", args, { stdio: quiet ? "ignore" : "inherit" });
const escapeXml = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const loaded = () => {
  try {
    launchctl(["print", service], true);
    return true;
  } catch {
    return false;
  }
};

switch (process.argv[2]) {
  case "install": {
    mkdirSync(join(homedir(), "Library", "LaunchAgents"), { recursive: true });
    mkdirSync(logDir, { recursive: true, mode: 0o700 });
    const args = [process.execPath, "--import", "tsx", "scripts/discover.ts"];
    const plist = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
      '<plist version="1.0"><dict>',
      '<key>Label</key><string>' + label + '</string>',
      '<key>WorkingDirectory</key><string>' + escapeXml(process.cwd()) + '</string>',
      '<key>ProgramArguments</key><array>' + args.map((arg) => '<string>' + escapeXml(arg) + '</string>').join("") + '</array>',
      '<key>StartCalendarInterval</key><dict><key>Hour</key><integer>8</integer><key>Minute</key><integer>0</integer></dict>',
      '<key>StandardOutPath</key><string>' + escapeXml(join(logDir, "discovery.log")) + '</string>',
      '<key>StandardErrorPath</key><string>' + escapeXml(join(logDir, "discovery-errors.log")) + '</string>',
      '</dict></plist>'
    ].join("\n");
    writeFileSync(agent, plist + "\n", { mode: 0o600 });
    if (loaded()) launchctl(["bootout", service]);
    launchctl(["enable", service]);
    launchctl(["bootstrap", domain, agent]);
    launchctl(["print", service], true);
    console.log("Discovery scheduled daily at 8:00 a.m. in this Mac's local timezone.");
    break;
  }
  case "run":
    launchctl(["kickstart", service]);
    break;
  case "stop":
    if (loaded()) launchctl(["bootout", service]);
    launchctl(["disable", service]);
    console.log("Daily discovery stopped.");
    break;
  default:
    console.error("Expected install, run, or stop.");
    process.exitCode = 1;
}
