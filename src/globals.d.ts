declare module "*.css" {
  const sheet: CSSStyleSheet;

  export default sheet;
}

declare module "*.html" {
  const template: HTMLTemplateElement;

  export default template;
}