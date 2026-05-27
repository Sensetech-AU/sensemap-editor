/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import { logger } from './logging';

/**
 * A single 6-digit Braille cell represented as a boolean hextuple.
 *
 * The cell dots are arranged using the standard pattern:
 *
 * ```
 * 1 4
 * 2 5
 * 3 6
 * ```
 */
export class BrailleCell {

  static fromLiteral(one: boolean, four: boolean,
                     two: boolean, five: boolean,
                     three: boolean, six: boolean) {
    return new BrailleCell([one, two, three, four, five, six]);
  }

  readonly dots: [boolean, boolean, boolean, boolean, boolean, boolean];

  constructor(dots: [boolean, boolean, boolean, boolean, boolean, boolean]) {
    this.dots = [...dots];
  }

}

/**
 * Looks up a Braille cell corresponding to the given string in a given dictionary.
 *
 * @returns the {@link BrailleCell} representing the given letter or
 * sequence from the given dictionary
 * @param dictionary - object mapping from a string to {@link BrailleCell}
 * @param letter - a letter or sequence that exists as a key in the dictionary
 * @throws {Error} if no matching cell was found
 */
export function getCell(dictionary: Map<string, BrailleCell>,
                        letter: string): BrailleCell {
  const cell = dictionary.get(letter);
  if (cell === undefined) {
    throw Error('Unknown letter: "${letter}"');
  }
  return cell;
}

const englishGrade2: Map<string, BrailleCell> = new Map([
  // 1st decade
  ['a', BrailleCell.fromLiteral(
    true, false,
    false, false,
    false, false
  )],
  ['b', BrailleCell.fromLiteral(
    true, false,
    true, false,
    false, false
  )],
  ['c', BrailleCell.fromLiteral(
    true, true,
    false, false,
    false, false
  )],
  ['d', BrailleCell.fromLiteral(
    true, true,
    false, true,
    false, false
  )],
  ['e', BrailleCell.fromLiteral(
    true, false,
    false, true,
    false, false
  )],
  ['f', BrailleCell.fromLiteral(
    true, true,
    true, false,
    false, false
  )],
  ['g', BrailleCell.fromLiteral(
    true, true,
    true, true,
    false, false
  )],
  ['h', BrailleCell.fromLiteral(
    true, false,
    true, true,
    false, false
  )],
  ['i', BrailleCell.fromLiteral(
    false, true,
    true, false,
    false, false
  )],
  ['j', BrailleCell.fromLiteral(
    false, true,
    true, true,
    false, false
  )],

  // 2nd decade
  ['k', BrailleCell.fromLiteral(
    true, false,
    false, false,
    true, false
  )],
  ['l', BrailleCell.fromLiteral(
    true, false,
    true, false,
    true, false
  )],
  ['m', BrailleCell.fromLiteral(
    true, true,
    false, false,
    true, false
  )],
  ['n', BrailleCell.fromLiteral(
    true, true,
    false, true,
    true, false
  )],
  ['o', BrailleCell.fromLiteral(
    true, false,
    false, true,
    true, false
  )],
  ['p', BrailleCell.fromLiteral(
    true, true,
    true, false,
    true, false
  )],
  ['q', BrailleCell.fromLiteral(
    true, true,
    true, true,
    true, false
  )],
  ['r', BrailleCell.fromLiteral(
    true, false,
    true, true,
    true, false
  )],
  ['s', BrailleCell.fromLiteral(
    false, true,
    true, false,
    true, false
  )],
  ['t', BrailleCell.fromLiteral(
    false, true,
    true, true,
    true, false
  )],

  // 3rd decade
  ['u', BrailleCell.fromLiteral(
    true, false,
    false, false,
    true, true
  )],
  ['v', BrailleCell.fromLiteral(
    true, false,
    true, false,
    true, true
  )],
  ['x', BrailleCell.fromLiteral(
    true, true,
    false, false,
    true, true
  )],
  ['y', BrailleCell.fromLiteral(
    true, true,
    false, true,
    true, true
  )],
  ['z', BrailleCell.fromLiteral(
    true, false,
    false, true,
    true, true
  )],
  ['and', BrailleCell.fromLiteral(
    true, true,
    true, false,
    true, true
  )],
  ['or', BrailleCell.fromLiteral(
    true, true,
    true, true,
    true, true
  )],
  ['for', BrailleCell.fromLiteral(
    true, false,
    true, true,
    true, true
  )],
  ['of', BrailleCell.fromLiteral(
    false, true,
    true, false,
    true, true
  )],
  ['the', BrailleCell.fromLiteral(
    false, true,
    true, true,
    true, true
  )],

  // 4th decade
  ['ch', BrailleCell.fromLiteral(
    true, false,
    false, false,
    false, true
  )],
  ['gh', BrailleCell.fromLiteral(
    true, false,
    true, false,
    false, true
  )],
  ['sh', BrailleCell.fromLiteral(
    false, true,
    false, false,
    true, true
  )],
  ['th', BrailleCell.fromLiteral(
    true, true,
    false, true,
    false, true
  )],
  ['wh', BrailleCell.fromLiteral(
    true, false,
    false, true,
    false, true
  )],
  ['ed', BrailleCell.fromLiteral(
    true, true,
    true, false,
    false, true
  )],
  ['er', BrailleCell.fromLiteral(
    true, true,
    true, true,
    false, true
  )],
  ['ou', BrailleCell.fromLiteral(
    true, false,
    true, true,
    false, true
  )],
  ['ow', BrailleCell.fromLiteral(
    false, true,
    true, false,
    false, true
  )],
  ['w', BrailleCell.fromLiteral(
    false, true,
    true, true,
    false, true
  )],

  // 5th decade
  [',', BrailleCell.fromLiteral(
    false, false,
    true, false,
    false, false,
  )],
  [';', BrailleCell.fromLiteral(
    false, false,
    true, false,
    true, false,
  )],
  [':', BrailleCell.fromLiteral(
    false, false,
    true, true,
    false, false,
  )],
  ['.', BrailleCell.fromLiteral(
    false, false,
    true, true,
    false, true,
  )],
  ['en', BrailleCell.fromLiteral(
    false, false,
    true, false,
    false, true,
  )],
  ['!', BrailleCell.fromLiteral(
    false, false,
    true, true,
    true, false,
  )],
  ['()', BrailleCell.fromLiteral(
    false, false,
    true, true,
    true, true,
  )],
  ['?', BrailleCell.fromLiteral(
    false, false,
    true, false,
    true, true,
  )],
  ['in', BrailleCell.fromLiteral(
    false, false,
    false, true,
    true, false,
  )],
  ['"', BrailleCell.fromLiteral(
    false, false,
    false, true,
    true, true,
  )],

  // bottom row
  ['\'', BrailleCell.fromLiteral(
    false, false,
    false, false,
    true, false
  )],

  // shifted right
  ['accent', BrailleCell.fromLiteral(
    false, true,
    false, false,
    false, false
  )],
  ['abbrev', BrailleCell.fromLiteral(
    false, true,
    false, true,
    false, false
  )],
  ['st', BrailleCell.fromLiteral(
    false, true,
    false, false,
    true, false
  )],
  ['ar', BrailleCell.fromLiteral(
    false, true,
    false, true,
    true, false
  )],
  ['ing', BrailleCell.fromLiteral(
    false, true,
    false, false,
    true, true
  )],
  ['ble', BrailleCell.fromLiteral(
    false, true,
    false, true,
    true, true
  )],
  ['emph', BrailleCell.fromLiteral(
    false, true,
    false, false,
    false, true
  )],
  ['abbrev1', BrailleCell.fromLiteral(
    false, true,
    false, true,
    false, true
  )],
  ['abbrev2', BrailleCell.fromLiteral(
    false, false,
    false, true,
    false, false
  )],
  ['(letter)', BrailleCell.fromLiteral(
    false, false,
    false, true,
    false, true
  )],
  ['(caps)', BrailleCell.fromLiteral(
    false, false,
    false, false,
    false, true
  )],
  [' ', BrailleCell.fromLiteral(
    false, false,
    false, false,
    false, false
  )]
]);

englishGrade2.set('(num)', getCell(englishGrade2, 'ble'))

for (const [number, letter] of [
  ['1', 'a'],
  ['2', 'b'],
  ['3', 'c'],
  ['4', 'd'],
  ['5', 'e'],
  ['6', 'f'],
  ['7', 'g'],
  ['8', 'h'],
  ['9', 'i'],
  ['0', 'j']
]) {
  englishGrade2.set(number, getCell(englishGrade2, letter));
}

/**
 * Returns the English Braille cell corresponding to the given string.
 *
 * @returns the {@link BrailleCell} representing the given letter or sequence
 * @param letter - an English Braille letter or sequence
 * @throws {Error} if no matching cell was found
 */
export function getEnglishCell(letter: string): BrailleCell {
  return getCell(englishGrade2, letter);
}

enum CharacterType {
  UPPER,
  LOWER,
  NUMBER,
  SPACE,
  OTHER
}

function typeOfCharacter(char: string): CharacterType {
  if (/\s/.test(char)) {
    return CharacterType.SPACE;
  } else if (/\p{Number}/u.test(char)) {
    return CharacterType.NUMBER;
  } else if (/\p{Lowercase_Letter}/u.test(char)) {
    return CharacterType.LOWER;
  } else if (/\p{Uppercase_Letter}/u.test(char)) {
    return CharacterType.UPPER;
  }
  return CharacterType.OTHER;
}

/**
 * Converts a `string` to an array of English {@BrailleCell} instances.
 *
 * @returns an array containing the Braille transliteration of the
 * given text
 * @param text - a string containing English text
 */
export function englishToBraille(text: string): BrailleCell[] {
  const caps = getCell(englishGrade2, '(caps)');
  const letter = getCell(englishGrade2, '(letter)');
  const num = getCell(englishGrade2, '(num)');

  const cells: BrailleCell[] = [];
  let lastType: CharacterType = CharacterType.SPACE;
  for (const char of [...text]) {
    let next = englishGrade2.get(char.toLocaleLowerCase());
    if (next !== undefined) {
      let nextType = typeOfCharacter(char);
      switch (lastType) {
        case CharacterType.LOWER:
        case CharacterType.UPPER:
          switch (nextType) {
            case CharacterType.LOWER:
              // common case
              cells.push(next);
              break;

            case CharacterType.UPPER:
              cells.push(caps);
              cells.push(next);
              break;

            case CharacterType.NUMBER:
              cells.push(num);
              cells.push(next);
              break;

            default:
              cells.push(next);
          }
          break;

        case CharacterType.NUMBER:
          switch (nextType) {
            case CharacterType.LOWER:
              cells.push(letter);
              cells.push(next);
              break;

            case CharacterType.UPPER:
              cells.push(caps);
              cells.push(next);
              break;

            default:
              cells.push(next);
          }
          break;

        case CharacterType.SPACE:
          switch (nextType) {
            case CharacterType.SPACE:
              // coalesce consecutive spaces
              break;

            case CharacterType.UPPER:
              cells.push(caps);
              cells.push(next);
              break;

            case CharacterType.NUMBER:
              cells.push(num);
              cells.push(next);
              break;

            default:
              cells.push(next);
          }
          break;

        default:
          cells.push(next);
      }
      lastType = nextType;
    } else {
      logger.warn(`Character not present in englishGrade2 Braille: "${char}"`);
    }
  }
  return cells;
}
