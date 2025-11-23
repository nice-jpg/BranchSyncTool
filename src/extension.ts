import * as vscode from 'vscode';
import settings from './configuration';
import { ViewData, getViewContent } from './view';
import Git from './git';

export function activate(context: vscode.ExtensionContext) {

	const provider = new ColorsViewProvider(context.extensionUri);

	context.subscriptions.push(
		vscode.window.registerWebviewViewProvider(ColorsViewProvider.viewType, provider));
}

type GitRepoInfo = {
	dev: {
		repo: Git;
		branch: string;
		tag: string;
	};
	master: {
		repo: Git;
		branch: string;
		tag: string;
		remote: string[];
	};
}

class ColorsViewProvider implements vscode.WebviewViewProvider {

	public static readonly viewType = 'calicoColors.colorsView';
	private _view?: vscode.WebviewView;
	private _git?: GitRepoInfo;

	constructor(
		private readonly _extensionUri: vscode.Uri,
	) {
		this.InitRepoInfo();
	}

	public resolveWebviewView(
		webviewView: vscode.WebviewView,
		_context: vscode.WebviewViewResolveContext,
		_token: vscode.CancellationToken,
	) {
		this._view = webviewView;

		webviewView.webview.options = {
			// Allow scripts in the webview
			enableScripts: true,

			localResourceRoots: [
				this._extensionUri
			]
		};

		webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

		webviewView.webview.onDidReceiveMessage(data => {
			switch (data.type) {
				case 'syncRepoInfo':
				{
					this.UpdateRepoInfoView();
					break;
				}
			}
		});
	}

	public UpdateRepoInfoView() {
		if (!this._view) {
			return;
		}
		const repoInfo = this.getRepoInfo();
		const data = {
			devBranch: repoInfo.dev.branch,
			devTag: repoInfo.dev.tag,
			masterBranch: repoInfo.master.branch,
			masterTag: repoInfo.master.tag,
		}
		this._view.webview.postMessage({ type: 'updateRepoInfo', data: data });
	}

	public InitRepoInfo() {
		let info = this.getRepoInfo();
		if (!info.master.remote.includes('localDev')) {
			const master = info.master.repo;
			master.AddRemote('localDev', master.Path());
			info = this.getRepoInfo();
		}
		this._git = info;
	}

	public getRepoInfo() {
		const dev_path = vscode.workspace.getConfiguration('branchSyncTool').get(settings.DEV_REPOSITORY_PATH);
		const master_path = vscode.workspace.getConfiguration('branchSyncTool').get(settings.MASTER_REPOSITORY_PATH);

		const dev = new Git(dev_path as string);
		const master = new Git(master_path as string);
	
		return {
			dev: {
				repo: dev,
				branch: dev.CurrentBranch(),
				tag: dev.Logs(1)[0]?.hash.slice(0, 8) || '',
			},
			master: {
				repo: master,
				branch: master.CurrentBranch(),
				tag: dev.Logs(1)[0]?.hash.slice(0, 8) || '',
				remote: master.RemoteBranches()
			}
		};
	}

	private _getHtmlForWebview(webview: vscode.Webview) {
		// Get the local path to main script run in the webview, then convert it to a uri we can use in the webview.
		const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'main.js'));

		// Do the same for the stylesheet.
		const styleResetUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'reset.css'));
		const styleVSCodeUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'vscode.css'));
		const styleMainUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'main.css'));

		// Use a nonce to only allow a specific script to be run.
		const nonce = getNonce();

		const viewData: ViewData = {
			csp: {
				cspSource: webview.cspSource,
				nonce: nonce,
			},
			style: {
				styleResetUri: styleResetUri.toString(),
				styleVSCodeUri: styleVSCodeUri.toString(),
				styleMainUri: styleMainUri.toString(),
				scriptUri: scriptUri.toString()
			},
			data: {}
		};
		return getViewContent(viewData);
	}
}

function getNonce() {
	let text = '';
	const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
	for (let i = 0; i < 32; i++) {
		text += possible.charAt(Math.floor(Math.random() * possible.length));
	}
	return text;
}
