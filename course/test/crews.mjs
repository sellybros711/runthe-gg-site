/* A COURSE FOR A TEST, with nobody on it: a new course since 2026-12-24 starts with three people in training, and a test about one station, one hire or
   one rule fills the jobs it needs itself. (Every course from before that date with no hires is one of these, so it is a real course too.) */
import { newCourse } from '../sim.js';
export function unstaffed(cfg, map, seed) { return Object.assign(newCourse(cfg, map, seed), { staff: {}, crew: {} }); }
