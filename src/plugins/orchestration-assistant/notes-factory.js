import c1 from './notes/c1.jsx';
import d1 from './notes/d1.jsx';
import e1 from './notes/e1.jsx';
import f1 from './notes/f1.jsx';
import g1 from './notes/g1.jsx';
import a1 from './notes/a1.jsx';
import h1 from './notes/h1.jsx';
import c2 from './notes/c2.jsx';
import d2 from './notes/d2.jsx';
import e2 from './notes/e2.jsx';
import f2 from './notes/f2.jsx';
import g2 from './notes/g2.jsx';
import a2 from './notes/a2.jsx';
import h2 from './notes/h2.jsx';
import c3 from './notes/c3.jsx';
import d3 from './notes/d3.jsx';
import e3 from './notes/e3.jsx';
import f3 from './notes/f3.jsx';
import g3 from './notes/g3.jsx';
import a3 from './notes/a3.jsx';
import h3 from './notes/h3.jsx';
import c4 from './notes/c4.jsx';
import d4 from './notes/d4.jsx';
import e4 from './notes/e4.jsx';
import f4 from './notes/f4.jsx';
import g4 from './notes/g4.jsx';
import a4 from './notes/a4.jsx';
import h4 from './notes/h4.jsx';
import c5 from './notes/c5.jsx';
import d5 from './notes/d5.jsx';
import e5 from './notes/e5.jsx';
import f5 from './notes/f5.jsx';
import g5 from './notes/g5.jsx';
import a5 from './notes/a5.jsx';
import h5 from './notes/h5.jsx';
import c6 from './notes/c6.jsx';
import d6 from './notes/d6.jsx';
import e6 from './notes/e6.jsx';
import f6 from './notes/f6.jsx';
import g6 from './notes/g6.jsx';
import a6 from './notes/a6.jsx';
import h6 from './notes/h6.jsx';
import c7 from './notes/c7.jsx';
import d7 from './notes/d7.jsx';
import e7 from './notes/e7.jsx';
import f7 from './notes/f7.jsx';
import g7 from './notes/g7.jsx';
import a7 from './notes/a7.jsx';
import h7 from './notes/h7.jsx';
import c8 from './notes/c8.jsx';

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
