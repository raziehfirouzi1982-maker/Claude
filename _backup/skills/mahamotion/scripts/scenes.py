import math
from lib import c01, spring, ease_out_cubic, ease_io, lerp
import layered as LY


STILL = lambda t: (0.0, 0.0, 0.0, 1.0, 1.0)


def bob(amp=10, f=0.6, ph=0.0, rot=0.0):
    return STILL


def fly(t0, dur, dx0, dy0, rot0=0.0, then=None):
    def f(t):
        e = ease_io(c01((t - t0) / (dur * 1.5)))
        r = (dx0 * (1 - e), dy0 * (1 - e), rot0 * (1 - e), 1.0, c01((t - t0) / 0.15))
        if then: a = then(t); r = (r[0] + a[0], r[1] + a[1], r[2] + a[2], r[3] * a[3], r[4] * a[4])
        return r
    return f


def snap(t0, dx0, dy0):
    """handcuff halves: start joined, snap apart with spring"""
    def f(t):
        sp = ease_out_cubic((t - t0) / 0.9) if t > t0 else 0.0
        return (dx0 * (1 - sp), dy0 * (1 - sp), 0.0, 1.0, 1.0)
    return f


def drift(vx, vy):
    return STILL


def swing(t0, amp, f=1.4):
    return STILL


def pulse(t0):
    return lambda t: c01((t - t0) / 1.2) * (0.75 + 0.25 * math.sin((t - t0) * 1.2)) if t > t0 else 0.0


def twinkle(t):
    return (0.0, 0.0, 0.0, 1.0, 1.0)


def S(name, kind, t0, dur=0.9, **k):
    # calmer pacing: everything paints in more slowly
    dur = dur * (1.6 if kind in ('ink', 'grow', 'l2r', 'r2l', 'twinkle') else 1.35 if kind == 'stroke' else 1.3)
    d = dict(name=name, kind=kind, t0=t0, dur=dur); d.update(k); return d


SC = {}
SC['01'] = dict(anchor=(.5, .3), text_at=99, layers=[
    S('01__01_blue_stroke', 'stroke', -0.15, 3.4, start='top', ease='io'),
    S('01__02_tazhib_ornaments', 'grow', 0.5, 3.6, ref='01__01_blue_stroke', k=1.06),
])
SC['01b'] = dict(anchor=(.5, .6), text_at=99, layers=[
    S('01__01_blue_stroke', 'stroke', 60.85, 2.6, start='bottom', ease='io', seed=3),
    S('01__02_tazhib_ornaments', 'grow', 61.4, 2.8, ref='01__01_blue_stroke', k=1.06, start='bottom'),
])
SC['02a'] = dict(anchor=(.52, .6), text_at=1, layers=[
    S('02-1__01_faded_background_art', 'grow', 6.15, 1.8, ref='02-1__01_faded_background_art', k=0.9),
    S('02-1__02_closed_book', 'ink', 6.35, 0.8, k=1.1, anim=fly(6.35, 0.9, 0, -140, -6, then=bob(6, 0.4))),
])
SC['02b'] = dict(anchor=(.5, .6), text_at=3, layers=[
    S('02__02_blue_ribbons', 'stroke', 6.6, 2.4, start='bottom', ease='io'),
    S('02__01_open_book', 'ink', 6.3, 1.2, k=1.08),
    S('02__03_tazhib_ornaments', 'grow', 7.4, 2.6, ref='02__02_blue_ribbons', k=1.03),
    S('02__04_microscope_top', 'pop', 9.44, 0.6, k=1.12, anim=bob(8, 0.5)),
    S('02__05_microscope_small', 'pop', 9.74, 0.6, k=1.12, anim=bob(7, 0.6, 1)),
    S('02__06_atom', 'pop', 10.04, 0.6, k=1.15, anim=STILL),
    S('02__07_observatory', 'pop', 10.5, 0.6, k=1.12),
    S('02__08_constellations_moons', 'grow', 10.8, 1.0, ref='02__02_blue_ribbons', k=1.2, anim=twinkle),
])
LY.REFSTART['02__02_blue_ribbons'] = 'bottom'
LY.REFSTART['02-1__01_faded_background_art'] = 'top'
SC['class'] = dict(anchor=(.5, .62), text_at=99, layers=[
    S('class__01_ink_ribbon_and_eslimi_complete', 'stroke', 11.3, 2.0, start='bottom'),
    S('class__02_school_building_fixed_complete', 'ink', 11.5, 1.0, k=1.05),
    S('class__03_iran_flag_and_pole', 'ink', 11.9, 0.8, k=1.08, anim=STILL),
    S('class__04_teacher_and_blackboard_complete', 'ink', 12.58, 0.9, k=1.1),
    S('class__05_classroom_wall_map_clock', 'ink', 13.04, 0.9, k=1.0),
    S('class__06_classroom_students_upper_complete', 'ink', 13.66, 0.9, k=1.1),
    S('class__07_students_lower_right_complete', 'ink', 14.14, 0.9, k=1.14),
    S('class__08_sparkles_and_constellation', 'twinkle', 14.4, 0.8, k=1.25, anim=twinkle),
])
LY.REFSTART['class__01_ink_ribbon_and_eslimi_complete'] = 'bottom'
SC['03'] = dict(anchor=(.5, .64), text_at=3, layers=[
    S('03__03_mountain', 'ink', 15.2, 1.2, k=0.85),
    S('03__01_blue_ribbon', 'stroke', 15.1, 1.6, start='top'),
    S('03__02_tazhib_ornaments', 'grow', 15.45, 1.8, ref='03__01_blue_ribbon', k=1.03),
    S('03__05_young_man_fixed', 'ink', 16.52, 0.9, k=1.12, anim=fly(16.52, 1.0, 0, 60)),
    S('03__04_phoenix', 'ink', 17.1, 0.7, k=1.2, anim=fly(17.1, 0.9, 120, 140, -10, then=bob(14, 0.5))),
])
LY.REFSTART['03__01_blue_ribbon'] = 'top'
SC['haq'] = dict(anchor=(.45, .5), text_at=99, layers=[
    S('haq__01_ink_ribbon_and_eslimi_complete', 'stroke', 15.2, 3.0, start='top'),
    S('haq__02_scales_of_justice', 'ink', 17.62, 0.8, k=1.1, anim=swing(17.6, 6)),
    S('haq__05_handcuff_left', 'ink', 18.3, 0.4, k=1.12, anim=snap(18.62, 110, -30)),
    S('haq__06_handcuff_right', 'ink', 18.3, 0.4, k=1.12, anim=snap(18.62, -140, 40)),
    S('haq__07_handcuff_breaking_sparks', 'pop', 18.62, 0.5, k=1.15),
    S('haq__10_mountains', 'ink', 15.5, 1.4, k=0.9),
    S('haq__09_cypress_tree', 'ink', 16.6, 1.2, k=1.05),
    S('haq__08_golden_olive_branch', 'ink', 19.66, 0.9, k=1.1),
    S('haq__13_clouds_complete', 'ink', 20.3, 1.0, k=1.1, anim=drift(18, 6)),
    S('haq__11_golden_phoenix', 'ink', 20.44, 0.7, k=1.15, anim=fly(20.44, 0.9, -80, 160, 8, then=bob(10, 0.5))),
    S('haq__12_arrow', 'ink', 20.55, 0.35, k=1.2, anim=fly(20.55, 0.45, -520, 380)),
])
SC['04'] = dict(anchor=(.5, .45), text_at=2, layers=[
    S('04__01_ornate_frame', 'stroke', 21.95, 1.8, start='top'),
    S('04__02_calligraphy_text', 'r2l', 22.35, 1.2, k=1.03),
    S('04__03_open_book', 'ink', 24.1, 0.9, k=1.08),
    S('04__04_quill_feather', 'ink', 24.6, 0.9, k=1.12, anim=bob(8, 0.4, 0, 3)),
    S('04__05_dog_tag_chain', 'ink', 25.36, 0.8, k=1.15, anim=swing(25.4, 7, 0.9)),
])
SC['goftan'] = dict(anchor=(.55, .55), text_at=2, layers=[
    S('goftan__02_ink_ribbon_and_blue_eslimi_complete', 'stroke', 29.1, 1.8, start='bottom'),
    S('goftan__03_golden_eslimi_border_complete', 'grow', 29.5, 1.8, ref='goftan__02_ink_ribbon_and_blue_eslimi_complete', k=1.04),
    S('goftan__04_speaker_silhouette', 'ink', 29.7, 1.0, k=1.06),
    S('goftan__05_podium_and_microphone', 'ink', 30.3, 0.9, k=1.1),
    S('goftan__06_floating_paper_top', 'pop', 32.56, 0.6, k=1.2, anim=bob(14, 0.45, 0, 6)),
    S('goftan__07_floating_paper_bottom', 'pop', 32.82, 0.6, k=1.2, anim=bob(12, 0.5, 2, -5)),
    S('goftan__01_sound_waves_and_ribbon_complete', 'l2r', 33.72, 1.1, k=1.05),
    S('goftan__08_ear', 'ink', 34.4, 0.6, k=1.1),
    S('goftan__09_listener_silhouette', 'ink', 34.5, 0.7, k=1.06),
])
LY.REFSTART['goftan__02_ink_ribbon_and_blue_eslimi_complete'] = 'bottom'
SC['konesh'] = dict(anchor=(.45, .6), text_at=1, layers=[
    S('konesh__01_ink_ribbon_and_eslimi_complete', 'stroke', 35.1, 2.2, start='bottom', ease='io'),
    S('konesh__02_wall_newspaper_and_students_complete', 'ink', 36.32, 1.0, k=1.1),
    S('konesh__03_discussion_circle_students_complete', 'ink', 37.2, 1.0, k=1.08),
    S('konesh__04_students_books_and_model_complete', 'ink', 38.22, 1.0, k=1.14),
    S('konesh__05_sparkles_and_constellation', 'twinkle', 38.9, 0.8, k=1.25, anim=twinkle),
])
SC['06'] = dict(anchor=(.45, .4), text_at=2, layers=[
    S('06__01_blue_stroke', 'stroke', 41.7, 2.0, start='bottom', ease='io'),
    S('06__02_tazhib_ornaments', 'grow', 42.1, 2.0, ref='06__01_blue_stroke', k=1.04),
    S('06__03_medallion_toranj', 'ink', 42.94, 1.0, k=1.0, glow=pulse(43.2)),
])
LY.REFSTART['06__01_blue_stroke'] = 'bottom'
SC['06b'] = dict(anchor=(.44, .33), text_at=99, layers=[
    S('06__01_blue_stroke', 'stroke', 64.5, 2.2, start='top', ease='io', seed=5),
    S('06__02_tazhib_ornaments', 'grow', 64.9, 2.4, ref='06__01_blue_stroke', k=1.04, seed=6, start='top'),
    S('06__03_medallion_toranj', 'pop', 64.45, 0.8, k=1.0, glow=pulse(64.9)),
])
SC['07'] = dict(anchor=(.5, .55), text_at=2, layers=[
    S('07__01_blue_ribbon', 'stroke', 54.4, 1.9, start='bottom'),
    S('07__03_constellations_arabesque', 'grow', 55.0, 1.6, ref='07__01_blue_ribbon', k=1.05, anim=twinkle),
    S('07__02_observatory_telescope', 'ink', 54.9, 0.9, k=1.08),
    S('07__04_phoenix', 'ink', 55.38, 1.0, k=1.12, anim=fly(55.38, 1.2, 0, 120, 0, then=bob(12, 0.45))),
    S('07__06_book_left', 'pop', 56.9, 0.9, k=1.18),
    S('07__07_book_right', 'pop', 57.1, 0.9, k=1.2),
    S('07__05_floral_bouquet', 'grow', 56.2, 1.6, ref='07__01_blue_ribbon', k=1.04),
])
LY.REFSTART['07__01_blue_ribbon'] = 'bottom'
LY.REFSTART['01__01_blue_stroke'] = 'top'

SC['05'] = dict(anchor=(.5, .55), text_at=99, layers=[
    S('05h__09_navy_watercolor_ribbon', 'stroke', 49.45, 2.6, start='bottom', ease='io'),
    S('05h__10_ink_splashes', 'grow', 49.9, 2.2, ref='05h__09_navy_watercolor_ribbon', k=1.02, start='bottom'),
    S('05h__08_navy_eslimi_flowers', 'grow', 50.3, 2.4, ref='05h__09_navy_watercolor_ribbon', k=1.03, start='bottom'),
    S('05h__07_gold_eslimi', 'grow', 50.8, 2.2, ref='05h__09_navy_watercolor_ribbon', k=1.04, start='bottom'),
    S('05h__05_students_and_book', 'ink', 51.3, 1.4, k=1.1),
    S('05h__03_satellite_dish', 'ink', 51.8, 1.1, k=1.1),
    S('05h__02_satellite', 'ink', 52.05, 1.1, k=1.16, anim=fly(52.05, 1.6, -90, 30)),
    S('05h__06_raised_hands', 'ink', 52.54, 1.1, k=1.12),
    S('05h__04_dna_helix', 'ink', 52.8, 1.1, k=1.1),
    S('05h__01b_rocket_flame_and_stars', 'ink', 53.24, 0.9, k=1.14, anim=fly(53.24, 1.8, 0, 220)),
    S('05h__01a_rocket_body', 'ink', 53.24, 0.7, k=1.14, anim=fly(53.24, 1.8, 0, 220)),
])
LY.REFSTART['05h__09_navy_watercolor_ribbon'] = 'bottom'
