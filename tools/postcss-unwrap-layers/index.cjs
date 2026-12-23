// Old phone browsers (Android WebView, in-app browsers) drop everything inside
// @layer. Tailwind already emits its layers in cascade order, so unwrapping them
// keeps the same result: element resets first, then class selectors.
module.exports = () => ({
  postcssPlugin: "unwrap-layers",
  OnceExit(root) {
    root.walkAtRules("layer", (rule) => {
      if (rule.nodes) rule.replaceWith(rule.nodes);
      else rule.remove();
    });
  },
});
module.exports.postcss = true;
