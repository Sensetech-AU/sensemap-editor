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
});

test('English uppercase to Braille', () => {
  expect(braille.englishToBraille('Hello')).toEqual(
    [
      braille.getEnglishCell('(caps)'),
      braille.getEnglishCell('h'),
      braille.getEnglishCell('e'),
      braille.getEnglishCell('l'),
      braille.getEnglishCell('l'),
      braille.getEnglishCell('o'),
    ]
  );

  expect(braille.englishToBraille('HeLlO')).toEqual(
    [
      braille.getEnglishCell('(caps)'),
      braille.getEnglishCell('h'),
      braille.getEnglishCell('e'),
      braille.getEnglishCell('(caps)'),
      braille.getEnglishCell('l'),
      braille.getEnglishCell('l'),
      braille.getEnglishCell('(caps)'),
      braille.getEnglishCell('o'),
    ]
  );
});

test('English numbers to Braille', () => {
  expect(braille.englishToBraille('11')).toEqual(
    [
      braille.getEnglishCell('(num)'),
      braille.getEnglishCell('1'),
      braille.getEnglishCell('1'),
    ]
  );

  expect(braille.englishToBraille('1a')).toEqual(
    [
      braille.getEnglishCell('(num)'),
      braille.getEnglishCell('1'),
      braille.getEnglishCell('(letter)'),
      braille.getEnglishCell('a'),
   ]
  );

  expect(braille.englishToBraille('1A')).toEqual(
    [
      braille.getEnglishCell('(num)'),
      braille.getEnglishCell('1'),
      braille.getEnglishCell('(caps)'),
      braille.getEnglishCell('a'),
    ]
  );

  expect(braille.englishToBraille('1 a')).toEqual(
    [
      braille.getEnglishCell('(num)'),
      braille.getEnglishCell('1'),
      braille.getEnglishCell(' '),
      braille.getEnglishCell('a'),
    ]
  );

  expect(braille.englishToBraille('a 1')).toEqual(
    [
      braille.getEnglishCell('a'),
      braille.getEnglishCell(' '),
      braille.getEnglishCell('(num)'),
      braille.getEnglishCell('1'),
    ]
  );
});

test('English sentence', () => {
  expect(braille.englishToBraille('Hi 1st is')).toEqual(
    [
      braille.getEnglishCell('(caps)'),
      braille.getEnglishCell('h'),
      braille.getEnglishCell('i'),
      braille.getEnglishCell(' '),
      braille.getEnglishCell('(num)'),
      braille.getEnglishCell('1'),
      braille.getEnglishCell('(letter)'),
      braille.getEnglishCell('s'),
      braille.getEnglishCell('t'),
      braille.getEnglishCell(' '),
      braille.getEnglishCell('i'),
      braille.getEnglishCell('s'),
    ]
  );
});
