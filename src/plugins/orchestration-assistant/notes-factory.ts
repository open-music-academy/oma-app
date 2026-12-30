import c1 from './notes/c1.tsx';
import d1 from './notes/d1.tsx';
import e1 from './notes/e1.tsx';
import f1 from './notes/f1.tsx';
import g1 from './notes/g1.tsx';
import a1 from './notes/a1.tsx';
import h1 from './notes/h1.tsx';
import c2 from './notes/c2.tsx';
import d2 from './notes/d2.tsx';
import e2 from './notes/e2.tsx';
import f2 from './notes/f2.tsx';
import g2 from './notes/g2.tsx';
import a2 from './notes/a2.tsx';
import h2 from './notes/h2.tsx';
import c3 from './notes/c3.tsx';
import d3 from './notes/d3.tsx';
import e3 from './notes/e3.tsx';
import f3 from './notes/f3.tsx';
import g3 from './notes/g3.tsx';
import a3 from './notes/a3.tsx';
import h3 from './notes/h3.tsx';
import c4 from './notes/c4.tsx';
import d4 from './notes/d4.tsx';
import e4 from './notes/e4.tsx';
import f4 from './notes/f4.tsx';
import g4 from './notes/g4.tsx';
import a4 from './notes/a4.tsx';
import h4 from './notes/h4.tsx';
import c5 from './notes/c5.tsx';
import d5 from './notes/d5.tsx';
import e5 from './notes/e5.tsx';
import f5 from './notes/f5.tsx';
import g5 from './notes/g5.tsx';
import a5 from './notes/a5.tsx';
import h5 from './notes/h5.tsx';
import c6 from './notes/c6.tsx';
import d6 from './notes/d6.tsx';
import e6 from './notes/e6.tsx';
import f6 from './notes/f6.tsx';
import g6 from './notes/g6.tsx';
import a6 from './notes/a6.tsx';
import h6 from './notes/h6.tsx';
import c7 from './notes/c7.tsx';
import d7 from './notes/d7.tsx';
import e7 from './notes/e7.tsx';
import f7 from './notes/f7.tsx';
import g7 from './notes/g7.tsx';
import a7 from './notes/a7.tsx';
import h7 from './notes/h7.tsx';
import c8 from './notes/c8.tsx';

const notesFactory = (from = 1, to = 50) => {
  const notes = [
    c1,
    d1,
    e1,
    f1,
    g1,
    a1,
    h1,
    c2,
    d2,
    e2,
    f2,
    g2,
    a2,
    h2,
    c3,
    d3,
    e3,
    f3,
    g3,
    a3,
    h3,
    c4,
    d4,
    e4,
    f4,
    g4,
    a4,
    h4,
    c5,
    d5,
    e5,
    f5,
    g5,
    a5,
    h5,
    c6,
    d6,
    e6,
    f6,
    g6,
    a6,
    h6,
    c7,
    d7,
    e7,
    f7,
    g7,
    a7,
    h7,
    c8
  ];

  const start = Math.max(0, from - 1);
  const end = Math.min(to, notes.length);

  return notes.slice(start, end);
};

export default notesFactory;
