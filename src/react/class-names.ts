export class ClassNames {
  static join(...names: readonly (string | undefined)[]): string {
    return names.filter(ClassNames.isPresent).join(' ');
  }

  private static isPresent(name: string | undefined): name is string {
    return name !== undefined && name !== '';
  }
}
