// Registry of every interactive simulation, keyed by the id used in [data-sim="…"].
import sim41 from './sim41.js';
import sim42 from './sim42wire.js';
import sim44lorentz from './sim44lorentz.js';
import sim44cyclotron from './sim44cyclotron.js';
import sim44prob1 from './sim44prob1.js';
import sim44prob2 from './sim44prob2.js';
import sim45currents from './sim45currents.js';
import sim45jprofiles from './sim45jprofiles.js';
import sim46continuity from './sim46continuity.js';
import sim46prob4 from './sim46prob4.js';
import sim47steady from './sim47steady.js';
import sim48biot from './sim48biot.js';
import sim48prob6 from './sim48prob6.js';
import sim48prob7 from './sim48prob7.js';
import sim48prob8a from './sim48prob8a.js';
import sim48prob8b from './sim48prob8b.js';
import sim49ampere from './sim49ampere.js';
import sim410divcurl from './sim410divcurl.js';
import sim411wire from './sim411wire.js';
import sim411sheet from './sim411sheet.js';
import sim411solenoid from './sim411solenoid.js';
import sim412cylinder from './sim412cylinder.js';
import sim413vecpot from './sim413vecpot.js';
import sim414multipole from './sim414multipole.js';
import sim414prob19 from './sim414prob19.js';
import sim415jfroma from './sim415jfroma.js';
import sim416flux from './sim416flux.js';
import sim417solenoidA from './sim417solenoidA.js';
import sim418cylA from './sim418cylA.js';
import sim21coulomb from './ch2/sim21coulomb.js';
import sim21prob1 from './ch2/sim21prob1.js';
import sim21prob2 from './ch2/sim21prob2.js';
import sim22dist from './ch2/sim22dist.js';
import sim23field from './ch2/sim23field.js';
import sim23prob3 from './ch2/sim23prob3.js';
import sim23prob4 from './ch2/sim23prob4.js';
import sim23prob5 from './ch2/sim23prob5.js';
import sim23prob6 from './ch2/sim23prob6.js';
import sim23prob7 from './ch2/sim23prob7.js';
import sim24flux from './ch2/sim24flux.js';
import sim24prob8 from './ch2/sim24prob8.js';
import sim24prob9 from './ch2/sim24prob9.js';
import sim24prob10 from './ch2/sim24prob10.js';
import sim24prob11 from './ch2/sim24prob11.js';
import sim24prob12 from './ch2/sim24prob12.js';
import sim24prob13 from './ch2/sim24prob13.js';
import sim24prob14 from './ch2/sim24prob14.js';
import sim24prob16 from './ch2/sim24prob16.js';
import sim24prob17 from './ch2/sim24prob17.js';
import sim24prob18 from './ch2/sim24prob18.js';
import sim24prob20a from './ch2/sim24prob20a.js';
import sim25divcurl from './ch2/sim25divcurl.js';
import sim25prob15 from './ch2/sim25prob15.js';
import sim25prob20b from './ch2/sim25prob20b.js';
import sim26potential from './ch2/sim26potential.js';
import sim26poisson from './ch2/sim26poisson.js';
import sim26prob21 from './ch2/sim26prob21.js';
import sim26prob22 from './ch2/sim26prob22.js';
import sim26prob23 from './ch2/sim26prob23.js';
import sim26prob24 from './ch2/sim26prob24.js';
import sim26prob25 from './ch2/sim26prob25.js';
import sim27work from './ch2/sim27work.js';
import sim27prob26 from './ch2/sim27prob26.js';
import sim27prob27 from './ch2/sim27prob27.js';
import sim28conductor from './ch2/sim28conductor.js';
import sim29cap from './ch2/sim29cap.js';
import sim29prob28 from './ch2/sim29prob28.js';
import sim31atom from './ch3/sim31atom.js';
import sim31prob1 from './ch3/sim31prob1.js';
import sim31molecule from './ch3/sim31molecule.js';
import sim31polarization from './ch3/sim31polarization.js';
import sim32dipole from './ch3/sim32dipole.js';
import sim32bound from './ch3/sim32bound.js';
import sim32equiv from './ch3/sim32equiv.js';
import sim32prob3a from './ch3/sim32prob3a.js';
import sim32prob3b from './ch3/sim32prob3b.js';
import sim33epd from './ch3/sim33epd.js';
import sim33gaussD from './ch3/sim33gaussD.js';
import sim33prob4 from './ch3/sim33prob4.js';
import sim34chi from './ch3/sim34chi.js';
import sim34boundfree from './ch3/sim34boundfree.js';
import sim34prob5 from './ch3/sim34prob5.js';
import sim34prob6 from './ch3/sim34prob6.js';
import sim34prob7 from './ch3/sim34prob7.js';
import sim34prob8 from './ch3/sim34prob8.js';
import sim34energy from './ch3/sim34energy.js';
import sim34prob9 from './ch3/sim34prob9.js';

import sim1add from './ch1/sim1add.js';
import sim1scale from './ch1/sim1scale.js';
import sim1dot from './ch1/sim1dot.js';
import sim1cross from './ch1/sim1cross.js';
import sim1vec from './ch1/sim1vec.js';
import sim1triple from './ch1/sim1triple.js';
import sim1unit from './ch1/sim1unit.js';
import sim1ex1 from './ch1/sim1ex1.js';
import sim1hw1 from './ch1/sim1hw1.js';
import sim1disp from './ch1/sim1disp.js';
import sim1fields from './ch1/sim1fields.js';
import sim1grad from './ch1/sim1grad.js';
import sim1div from './ch1/sim1div.js';
import sim1curl from './ch1/sim1curl.js';
import sim1lap from './ch1/sim1lap.js';
import sim1ident from './ch1/sim1ident.js';
import sim1line from './ch1/sim1line.js';
import sim1flux from './ch1/sim1flux.js';
import sim1vol from './ch1/sim1vol.js';
import sim1gauss from './ch1/sim1gauss.js';
import sim1stokes from './ch1/sim1stokes.js';
import sim1cyl from './ch1/sim1cyl.js';
import sim1sph from './ch1/sim1sph.js';
import sim1class from './ch1/sim1class.js';

export const sims = {
  // Chapter 1 - Vector Analysis (24 simulations, 1.1-1.9)
  sim1add, sim1scale, sim1dot, sim1cross,
  sim1vec, sim1triple, sim1unit, sim1ex1,
  sim1hw1, sim1disp, sim1fields, sim1grad,
  sim1div, sim1curl, sim1lap, sim1ident,
  sim1line, sim1flux, sim1vol, sim1gauss,
  sim1stokes, sim1cyl, sim1sph, sim1class,
  sim41, sim42, sim44lorentz, sim44cyclotron, sim44prob1, sim44prob2,
  sim45currents, sim45jprofiles, sim46continuity, sim46prob4, sim47steady,
  sim48biot, sim48prob6, sim48prob7, sim48prob8a, sim48prob8b, sim49ampere,
  sim410divcurl, sim411wire, sim411sheet, sim411solenoid, sim412cylinder,
  sim413vecpot, sim415jfroma, sim416flux, sim417solenoidA, sim418cylA,
  sim414multipole, sim414prob19,
  // Chapter 2 — Electrostatics (38 simulations, §2.1–§2.9)
  sim21coulomb, sim21prob1, sim21prob2, sim22dist, sim23field, sim23prob3,
  sim23prob4, sim23prob5, sim23prob6, sim23prob7, sim24flux, sim24prob8,
  sim24prob9, sim24prob10, sim24prob11, sim24prob12, sim24prob13, sim24prob14,
  sim24prob16, sim24prob17, sim24prob18, sim24prob20a, sim25divcurl, sim25prob15,
  sim25prob20b, sim26potential, sim26poisson, sim26prob21, sim26prob22, sim26prob23,
  sim26prob24, sim26prob25, sim27work, sim27prob26, sim27prob27, sim28conductor,
  sim29cap, sim29prob28,
  // Chapter 3 — Electric Field in Matter (20 simulations, §3.1–§3.4)
  sim31atom, sim31prob1, sim31molecule, sim31polarization,
  sim32dipole, sim32bound, sim32equiv, sim32prob3a, sim32prob3b,
  sim33epd, sim33gaussD, sim33prob4,
  sim34chi, sim34boundfree, sim34prob5, sim34prob6, sim34prob7, sim34prob8,
  sim34energy, sim34prob9,
};
