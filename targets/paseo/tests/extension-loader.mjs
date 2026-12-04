export function resolve(specifier, context, next) {
  const bare = specifier.startsWith(".") && !/\.[a-z]+$/.test(specifier);
  return next(bare ? `${specifier}.ts` : specifier, context);
}
