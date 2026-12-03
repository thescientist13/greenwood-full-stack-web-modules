/**
 * Enables using ESM to import HTML files as an HTML <template> element.
 * 
 * Rewrites HTML import attributes before the browser or bundler sees them,
 * the query parameter is an internal signal to the template loader.
 */
import fs from 'node:fs/promises';
import { parse, tokenizer } from 'acorn';
import { simple } from 'acorn-walk';

class HtmlModulesResource {
  extensions: string[];
  contentType: string;

  constructor() {
    this.extensions = ['html'];
    this.contentType = 'text/javascript';
  }

  async shouldServe(url: URL) {
    const { searchParams } = url;

    return url.protocol === 'file:' && url.pathname.endsWith('.html') && searchParams.get('type') === 'html';
  }

  async shouldIntercept(url: URL, request: Request, response: Response) {
    // Check the response type so compiled TypeScript is handled too.
    return /^(text|application)\/javascript(?:;|$)/i.test(response.headers.get('Content-Type') ?? '');
  }

  async intercept(url: URL, request: Request, response: Response) {
    const source = await response.text();
    const edits: { start: number; end: number; text: string }[] = [];
    
    simple(parse(source, { ecmaVersion: 'latest', sourceType: 'module' }), {
      ImportDeclaration(node) {
        const attributes = node.attributes ?? [];
        const html = attributes.some(({ key, value }) =>
          (key.type === 'Identifier' ? key.name : key.value) === 'type' && value.value === 'html'
        );

        if (!html) return;

        const specifier = String(node.source.value);
        // Preserve the relative path, existing query parameters, and fragment.
        // The `?type=html` query param tells serve() to return a JavaScript template module.
        const hashIndex = specifier.indexOf('#');
        const hash = hashIndex < 0 ? '' : specifier.slice(hashIndex);
        const path = hashIndex < 0 ? specifier : specifier.slice(0, hashIndex);
        const queryIndex = path.indexOf('?');
        const pathname = queryIndex < 0 ? path : path.slice(0, queryIndex);
        
        const query = new URLSearchParams(queryIndex < 0 ? '' : path.slice(queryIndex + 1));
        query.set('type', 'html');
        
        edits.push({ start: node.source.start, end: node.source.end, text: JSON.stringify(`${pathname}?${query}${hash}`) });

        // Tokenize the tail to handle trailing commas and comments containing braces.
        const tailStart = attributes[attributes.length - 1].end;
        const tokens = tokenizer(source.slice(tailStart), { ecmaVersion: 'latest' });
        let token = tokens.getToken();
        while (token.type.label !== '}') token = tokens.getToken();
        const end = tailStart + token.end;
        
        // Remove the unsupported attribute clause, keeping source line numbers stable.
        edits.push({ start: node.source.end, end, text: source.slice(node.source.end, end).replace(/[^\r\n]/g, '') });
      }
    });

    // Work backwards so each edit preserves the offsets of earlier imports.
    const body = edits.sort((a, b) => b.start - a.start).reduce(
      (body, { start, end, text }) => body.slice(0, start) + text + body.slice(end), source
    );

    return new Response(body, {
      headers: { 'Content-Type': this.contentType }
    });
  }

  async serve(url: URL) {
    const contents = await fs.readFile(url, 'utf-8');
    const body = `
      const template = document.createElement('template');
      template.innerHTML = ${JSON.stringify(contents)};
      export default template;
    `;

    return new Response(body, {
      headers: new Headers({
        'Content-Type': this.contentType
      })
    });
  }
}

export { HtmlModulesResource };
