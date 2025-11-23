import { execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";

function run(cmd: string, cwd: string): string {
    try {
        return execSync(cmd, { cwd, encoding: "utf-8" }).trim();
    } catch (e) {
        throw new Error(`Command failed: ${cmd}\n${e}`);
    }
}

interface GitLogEntry {
    hash: string; 
    author: string; 
    date: string; 
    message: string
}

class Git {
    private repoDir: string;
    constructor(repoDir: string) {
        this.repoDir = repoDir;
    }

    public Path(): string {
        return this.repoDir;
    }

    public CurrentBranch(): string {
        if (!this.isGitRepo()) {
            return '';
        }
        const output = run("git rev-parse --abbrev-ref HEAD", this.repoDir);
        return output;
    }

    public Branches(): string[] {
        if (!this.isGitRepo()) {
            return [];
        }
        const output = run("git branch --format='%(refname:short)'", this.repoDir);
        return output.split("\n").map(b => b.trim());
    }

    public RemoteBranches(): string[] {
        if (!this.isGitRepo()) {
            return [];
        }
        const output = run("git branch -r --format='%(refname:short)'", this.repoDir);
        const short_name = output.split("\n").map(b => b.trim());
        const remotes = new Set<string>();
        short_name.forEach(b => {
            const parts = b.split("/");
            if (parts.length > 1) {
                remotes.add(parts[0]);
            }
        });
        return Array.from(remotes);
    }

    public AddRemote(name: string, url: string): void {
        if (!this.isGitRepo()) {
            throw new Error("Not a git repository");
        }
        run(`git remote add ${name} ${url}`, this.repoDir);
    }
    
    public Logs(n: number = 5): GitLogEntry[] {
        if (!this.isGitRepo()) {
            return [];
        }
        const format =
            "--pretty=format:%H%x09%an%x09%ad%x09%s --date=iso";
        const output = run(`git log -n ${n} ${format}`, this.repoDir);

        return output.split("\n").map(line => {
            const [hash, author, date, message] = line.split("\t");
            return { hash, author, date, message };
        });
    }


    public getUnpushedCommits(branch: string): GitLogEntry[] {
        if (!this.hasUpstream(branch)) {
            return [];
        }

        const format = "--pretty=format:%H%x09%an%x09%ad%x09%s --date=iso";
        const output = run(`git log origin/${branch}..${branch} ${format}`, this.repoDir);

        if (!output) return [];

        return output.split("\n").map(line => {
            const [hash, author, date, message] = line.split("\t");
            return { hash, author, date, message };
        });
    }

    private isGitRepo(): boolean {
        return fs.existsSync(path.join(this.repoDir, ".git"));
    }

    private hasUpstream(branch: string): boolean {
        try {
            run(`git rev-parse --abbrev-ref ${branch}@{upstream}`, this.repoDir);
            return true;
        } catch {
            return false;
        }
    }
};


export default Git;