/*
 * Copyright © 2026 Sensetech Pty Ltd.
 * All rights reserved.
 */

import * as braille from './braille';

test('English letter to Braille cell', () => {
  expect(braille.getEnglishCell('a')).toEqual(
    braille.BrailleCell.fromLiteral(
      true, false,
      false, false,
      false, false
    )
  );
  expect(braille.getEnglishCell('1')).toEqual(
    braille.BrailleCell.fromLiteral(
      true, false,
      false, false,
      false, false
    )
  );
  expect(braille.getEnglishCell(' ')).toEqual(
    braille.BrailleCell.fromLiteral(
      false, false,
      false, false,
      false, false
    )
  );
});

test('English to Braille', () => {
  expect(braille.englishToBraille('mieou!')).toEqual(
    [
      braille.getEnglishCell('m'),
      braille.getEnglishCell('i'),
      braille.getEnglishCell('e'),
      braille.getEnglishCell('o'),
      braille.getEnglishCell('u'),
      braille.getEnglishCell('!')
    ]
  );

  expect(braille.englishToBraille('MiEOu!')).toEqual(
    [
      braille.getEnglishCell('m'),
      braille.getEnglishCell('i'),
      braille.getEnglishCell('e'),
      braille.getEnglishCell('o'),
      braille.getEnglishCell('u'),
      braille.getEnglishCell('!')
    ]
  );
});
