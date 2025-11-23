import * as fs from 'fs';
import * as path from 'path';

// 渲染模板函数
function renderTemplate(templatePath: string, data: { [key: string]: any }): string {
  const template = fs.readFileSync(templatePath, 'utf-8');

  return template.replace(/\${(.*?)}/g, (match, variableName) => {
    return variableName in data ? data[variableName] : match;
  });
}

interface ViewData {
  csp: {
    cspSource: string;
    nonce: string;
  }
  style: {
    styleResetUri: string;
    styleVSCodeUri: string;
    styleMainUri: string;
    scriptUri: string;
  }
  data: Record<string, string>;
}

function getViewContent(data: ViewData): string {
  const templatePath = path.join(__dirname, '..', 'media', 'template.html');
  return renderTemplate(templatePath, {
    ...data.csp,
    ...data.style,
    ...data.data
  });
}

export {
  ViewData,
  getViewContent
}