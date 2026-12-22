export function faMessage(
  template: string,
  fieldName: string,
  fistConstraint?: any,
  secondConstraint?: any,
): string {
  return template
    .replace(/\$property/g, () => fieldName)
    .replace(/\{constraint1\}/g, () => String(fistConstraint))
    .replace(/\{constraint2\}/g, () => String(secondConstraint));
}
