// The identifier's two private files. metro.config.js finds them in the folder "identifier", or gives
// something empty when they aren't there.
declare module 'identifier-model' {
  const model: number | object;
  export default model;
}
declare module 'identifier-labels' {
  const labels: object;
  export default labels;
}
