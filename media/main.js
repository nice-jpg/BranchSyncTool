// @ts-check

// This script will be run within the webview itself
// It cannot access the main VS Code APIs directly.
(function () {
    const vscode = acquireVsCodeApi();

    const oldState = vscode.getState() || { colors: [] };

    /** @type {Array<{ value: string }>} */
    let colors = oldState.colors;

    const sync = document.getElementById('sync');
    sync?.addEventListener('click', () => {
        SyncRepoInfo();
    });

    function SyncRepoInfo() {
        vscode.postMessage({ type: 'syncRepoInfo' });
    }

    // Handle messages sent from the extension to the webview
    window.addEventListener('message', event => {
        const message = event.data; // The json data that the extension sent
    });

}());


