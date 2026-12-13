export function faMessage(
  template: string,
  fieldName: string,
  fistConstraint?: any,
  secondConstraint?: any,
): string {
  return template
    .replace('$property', fieldName)
    .replace('{constraint1}', String(fistConstraint))
    .replace('{constraint2}', String(secondConstraint));
}
