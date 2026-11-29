export type Guide = {
  id: string;
  title: { en: string; de: string };
  videos: { en?: { youtubeId: string; title: string; channel: string; durationMin?: number }; de?: { youtubeId: string; title: string; channel: string; durationMin?: number } };
  difficulty: 'easy' | 'medium' | 'hard';
  minutes: number;
  tools: { en: string[]; de: string[] };
  steps: { en: string[]; de: string[] };
};

// All YouTube IDs come from YouTube search results and returned HTTP 200 from
// https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=ID&format=json (checked 2026-11-29).
export const guides: Guide[] = [
  {
    id: 'jeans_shorten',
    title: { en: 'Shorten jeans (keep the original hem)', de: 'Jeans kürzen (mit Originalsaum)' },
    videos: {
      en: { youtubeId: 'IfvUnjMaEpU', title: 'How to Shorten Jeans-Keep the Original Factory Jean Hem  - Pro results with Domestic Sewing Machine', channel: 'Notches Sewing', durationMin: 6 },
      de: { youtubeId: 'SZk9s3JZOSw', title: 'So kürzt du eine Jeans mit Originalsaum wie ein Profi in 10 Minuten | mit Anna von einfach nähen', channel: 'einfach nähen', durationMin: 8 },
    },
    difficulty: 'medium',
    minutes: 60,
    tools: {
      en: ['Sewing machine', 'Denim needle', 'Pins or clips', 'Measuring tape', 'Fabric scissors'],
      de: ['Nähmaschine', 'Jeansnadel', 'Stecknadeln oder Clips', 'Maßband', 'Stoffschere'],
    },
    steps: {
      en: [
        'Put the jeans on and mark the new length.',
        'Fold the hem up so the old hem meets the mark.',
        'Pin all around and sew close to the old hem edge.',
        'Trim the extra fabric, leaving about 1 cm.',
        'Finish the raw edge with a zigzag stitch.',
        'Fold the original hem down and press it flat.',
      ],
      de: [
        'Jeans anziehen und die neue Länge markieren.',
        'Saum nach oben falten, bis der alte Saum die Markierung trifft.',
        'Rundherum feststecken und dicht am alten Saum nähen.',
        'Überschüssigen Stoff abschneiden, etwa 1 cm stehen lassen.',
        'Offene Kante mit Zickzackstich versäubern.',
        'Originalsaum nach unten klappen und flach bügeln.',
      ],
    },
  },
  {
    id: 'trousers_shorten',
    title: { en: 'Hem dress trousers or chinos', de: 'Anzughose oder Chino kürzen' },
    videos: {
      en: { youtubeId: 'S4riD5a_vKg', title: 'How to EASILY Hem Pants At Home | Beginner Sewing Tutorial | Good Housekeeping', channel: 'Good Housekeeping', durationMin: 9 },
      de: { youtubeId: '8rjw0diNkTg', title: 'Hosen kürzen wie ein Profi: Einfache Methode in nur 6 Minuten!', channel: 'Schneider Ali', durationMin: 6 },
    },
    difficulty: 'medium',
    minutes: 45,
    tools: {
      en: ['Sewing machine or hand needle', 'Matching thread', 'Pins', "Tailor's chalk", 'Iron'],
      de: ['Nähmaschine oder Handnadel', 'Garn in passender Farbe', 'Stecknadeln', 'Schneiderkreide', 'Bügeleisen'],
    },
    steps: {
      en: [
        'Try the trousers on with your shoes and mark the length.',
        'Unpick the old hem and press the fold flat.',
        'Fold up the new hem and press it with an iron.',
        'Cut off extra fabric, keeping about 4 cm for the hem.',
        'Sew the hem by machine or with a blind stitch.',
        'Press again and check both legs are the same length.',
      ],
      de: [
        'Hose mit Schuhen anprobieren und die Länge markieren.',
        'Alten Saum auftrennen und die Bruchkante glatt bügeln.',
        'Neuen Saum umschlagen und mit dem Bügeleisen festbügeln.',
        'Überschuss abschneiden, etwa 4 cm für den Saum lassen.',
        'Saum mit der Maschine oder mit Blindstich nähen.',
        'Nochmal bügeln und prüfen, ob beide Beine gleich lang sind.',
      ],
    },
  },
  {
    id: 'waist_take_in',
    title: { en: 'Take in the waist', de: 'Bund enger machen' },
    videos: {
      en: { youtubeId: 'p2ev3NUCs_w', title: 'HOW TO: Take in the Waist of Your Jeans PROFESSIONALLY (Tutorial from a Professional Tailor)', channel: 'Kiana Bonollo', durationMin: 10 },
      de: { youtubeId: '2Zx56I5HqFY', title: 'Jeans einfach enger nähen! Schritt für Schritt und für AnfängerInnen I Näh-Basics #3', channel: 'Lauras Ministories', durationMin: 14 },
    },
    difficulty: 'hard',
    minutes: 90,
    tools: {
      en: ['Sewing machine', 'Seam ripper', 'Pins', "Tailor's chalk", 'Measuring tape'],
      de: ['Nähmaschine', 'Nahttrenner', 'Stecknadeln', 'Schneiderkreide', 'Maßband'],
    },
    steps: {
      en: [
        'Put the trousers on and pinch the extra fabric at the back.',
        'Mark how much to take in at the centre back.',
        'Unpick the waistband and belt loop at the back seam.',
        'Sew the new back seam, blending it into the old seam.',
        'Shorten the waistband, sew it back on, reattach the loop.',
        'Try them on and press the seam flat.',
      ],
      de: [
        'Hose anziehen und überschüssigen Stoff hinten abstecken.',
        'Markieren, wie viel in der hinteren Mitte weg soll.',
        'Bund und Gürtelschlaufe an der hinteren Naht auftrennen.',
        'Neue hintere Naht nähen und sanft in die alte übergehen lassen.',
        'Bund kürzen, wieder annähen und Schlaufe befestigen.',
        'Anprobieren und die Naht flach bügeln.',
      ],
    },
  },
  {
    id: 'legs_taper',
    title: { en: 'Taper trouser legs', de: 'Hosenbeine enger machen' },
    videos: {
      en: { youtubeId: 'DimRv4_ZCG8', title: 'How to taper your Trousers | Trousers alteration | Sewing Tutorial', channel: 'Elfie Sew', durationMin: 6 },
      de: { youtubeId: 'mqIWgula68M', title: 'HOSENBEINE einfach enger nähen!  Jeans & Hosen schmaler nähen für AnfängerInnen / Näh-Basics #1', channel: 'Lauras Ministories', durationMin: 8 },
    },
    difficulty: 'medium',
    minutes: 60,
    tools: {
      en: ['Sewing machine', 'Pins', "Tailor's chalk", 'Fabric scissors', 'Iron'],
      de: ['Nähmaschine', 'Stecknadeln', 'Schneiderkreide', 'Stoffschere', 'Bügeleisen'],
    },
    steps: {
      en: [
        'Turn the trousers inside out and put them on.',
        'Pin the leg seam to the new width.',
        'Draw a smooth line from knee or thigh to hem.',
        'Sew along the line and try the trousers on again.',
        'Cut off extra fabric and finish the edge with zigzag.',
        'Press the seam and repeat on the other leg.',
      ],
      de: [
        'Hose auf links drehen und anziehen.',
        'Beinnaht auf die neue Weite abstecken.',
        'Gleichmäßige Linie vom Knie oder Oberschenkel zum Saum zeichnen.',
        'Entlang der Linie nähen und die Hose erneut anprobieren.',
        'Überschuss abschneiden und die Kante mit Zickzack versäubern.',
        'Naht bügeln und am anderen Bein wiederholen.',
      ],
    },
  },
  {
    id: 'dress_shorten',
    title: { en: 'Shorten a dress or skirt', de: 'Kleid oder Rock kürzen' },
    videos: {
      en: { youtubeId: 'ybjIcrkG0FA', title: 'How to Hem a Skirt OR a Dress | Sew Anastasia', channel: 'Sew Anastasia', durationMin: 6 },
      de: { youtubeId: 'H7-ZxmRnCLk', title: 'Kleider kürzen - Maxikleid viel zu lang - wie kürzen?', channel: 'Poci Hontas (Pocihontas)', durationMin: 8 },
    },
    difficulty: 'easy',
    minutes: 45,
    tools: {
      en: ['Sewing machine', 'Pins', 'Measuring tape', "Tailor's chalk", 'Fabric scissors'],
      de: ['Nähmaschine', 'Stecknadeln', 'Maßband', 'Schneiderkreide', 'Stoffschere'],
    },
    steps: {
      en: [
        'Try the dress on and mark the new length.',
        'Measure up from the floor so the hem stays even.',
        'Add 2–3 cm for the hem and cut off the rest.',
        'Fold the edge over twice and press it with an iron.',
        'Pin and sew the hem close to the fold.',
        'Press the finished hem flat.',
      ],
      de: [
        'Kleid anziehen und die neue Länge markieren.',
        'Vom Boden aus messen, damit der Saum gerade bleibt.',
        '2–3 cm Saumzugabe lassen und den Rest abschneiden.',
        'Kante zweimal umschlagen und festbügeln.',
        'Feststecken und den Saum dicht an der Kante nähen.',
        'Fertigen Saum flach bügeln.',
      ],
    },
  },
  {
    id: 'dress_waist',
    title: { en: 'Take in a dress at the waist', de: 'Kleid an der Taille enger machen' },
    videos: {
      en: { youtubeId: 'VrzNK77l8rA', title: 'How to Take in a Dress | Sew Anastasia', channel: 'Sew Anastasia', durationMin: 9 },
      de: { youtubeId: 'NQhQFPnRQjU', title: 'How to.. A-Linen Kleid enger nähen + französische Naht | Thrift Flip #10 |  upcycling Kleidung', channel: 'Eva.monstera', durationMin: 5 },
    },
    difficulty: 'medium',
    minutes: 60,
    tools: {
      en: ['Sewing machine', 'Seam ripper', 'Pins', "Tailor's chalk", 'Iron'],
      de: ['Nähmaschine', 'Nahttrenner', 'Stecknadeln', 'Schneiderkreide', 'Bügeleisen'],
    },
    steps: {
      en: [
        'Turn the dress inside out and put it on.',
        'Pin the side seams where the dress is too loose.',
        'Mark a smooth new line from underarm to hip.',
        'Sew along the new line, the same on both sides.',
        'Try it on, then trim and finish the seam edges.',
        'Press the seams flat.',
      ],
      de: [
        'Kleid auf links drehen und anziehen.',
        'Seitennähte dort abstecken, wo das Kleid zu weit ist.',
        'Neue, gleichmäßige Linie von der Achsel bis zur Hüfte markieren.',
        'Auf beiden Seiten gleich entlang der Linie nähen.',
        'Anprobieren, dann Zugabe kürzen und Kanten versäubern.',
        'Nähte flach bügeln.',
      ],
    },
  },
  {
    id: 'straps_shorten',
    title: { en: 'Shorten dress straps', de: 'Träger kürzen' },
    videos: {
      en: { youtubeId: 'urbdsyF6mhQ', title: 'The Fastest Way To Shorten Dress Straps (Ep. 36)', channel: 'Sew Show with Shae', durationMin: 5 },
      de: { youtubeId: 'zgu3fNOlQyg', title: 'NÄHEN Träger kürzen | Nähen Änderungen | Grundlagenkurs Nähen | Nähen für Anfänger | Näh mit mir!', channel: 'Näh mit mir - kreative Stoffideen', durationMin: 11 },
    },
    difficulty: 'easy',
    minutes: 20,
    tools: {
      en: ['Needle and thread', 'Seam ripper', 'Pins', 'Small scissors'],
      de: ['Nadel und Faden', 'Nahttrenner', 'Stecknadeln', 'Kleine Schere'],
    },
    steps: {
      en: [
        'Put the dress on and pin the straps to the right length.',
        'Measure how much to take off each strap.',
        'Open the seam where the strap meets the back.',
        'Pull the strap through, trim it, and pin it in place.',
        'Sew the strap back in by hand or machine.',
      ],
      de: [
        'Kleid anziehen und Träger auf die richtige Länge abstecken.',
        'Messen, wie viel an jedem Träger weg soll.',
        'Naht öffnen, wo der Träger am Rücken angenäht ist.',
        'Träger durchziehen, kürzen und wieder feststecken.',
        'Träger von Hand oder mit der Maschine wieder annähen.',
      ],
    },
  },
  {
    id: 'sleeves_shorten',
    title: { en: 'Shorten jacket or coat sleeves', de: 'Ärmel an Jacke oder Mantel kürzen' },
    videos: {
      en: { youtubeId: 'CS11zigS7XU', title: "How to Shorten the Sleeves on a Jacket *professional tailor's process*", channel: 'Downtown Tailoring', durationMin: 14 },
      de: { youtubeId: 'OAwPBoVsOt0', title: 'Sakko Ärmel kürzen: Herren Sakko Ärmel richtig kürzen (Anleitung)', channel: 'Schneider Ali', durationMin: 6 },
    },
    difficulty: 'hard',
    minutes: 120,
    tools: {
      en: ['Sewing machine', 'Seam ripper', 'Pins', "Tailor's chalk", 'Iron'],
      de: ['Nähmaschine', 'Nahttrenner', 'Stecknadeln', 'Schneiderkreide', 'Bügeleisen'],
    },
    steps: {
      en: [
        'Put the jacket on and mark the new sleeve length.',
        'Open the lining at the sleeve hem from inside.',
        'Remove the buttons and unpick the old hem.',
        'Mark the new hem, trim the extra fabric, and press.',
        'Sew the lining back to the sleeve hem.',
        'Close the lining, sew the buttons back on, press.',
      ],
      de: [
        'Jacke anziehen und die neue Ärmellänge markieren.',
        'Futter am Ärmelsaum von innen öffnen.',
        'Knöpfe abnehmen und den alten Saum auftrennen.',
        'Neuen Saum markieren, Überschuss abschneiden und bügeln.',
        'Futter wieder an den Ärmelsaum nähen.',
        'Futter schließen, Knöpfe wieder annähen, bügeln.',
      ],
    },
  },
  {
    id: 'sides_take_in',
    title: { en: 'Take in at the side seams', de: 'An den Seitennähten enger machen' },
    videos: {
      en: { youtubeId: 'vf5e70W3M2g', title: 'Tapper Your Dress Shirt The Proper Way | Tailor Teaches', channel: 'Aspiring Gent', durationMin: 7 },
      de: { youtubeId: 'ihDGYtN4LjM', title: 'Bluse enger nähen, Hemd enger machen, Shirt enger nähen, Seitennähte nach innen versetzen', channel: 'Sarah Merk', durationMin: 5 },
    },
    difficulty: 'medium',
    minutes: 45,
    tools: {
      en: ['Sewing machine', 'Pins', "Tailor's chalk", 'Fabric scissors', 'Iron'],
      de: ['Nähmaschine', 'Stecknadeln', 'Schneiderkreide', 'Stoffschere', 'Bügeleisen'],
    },
    steps: {
      en: [
        'Turn the shirt inside out and put it on.',
        'Pin the extra fabric evenly at both side seams.',
        'Draw a smooth line from underarm to hem.',
        'Sew along the line and try it on again.',
        'Trim the seam and finish the edge with zigzag.',
        'Press the seams toward the back.',
      ],
      de: [
        'Oberteil auf links drehen und anziehen.',
        'Überschüssigen Stoff an beiden Seitennähten gleichmäßig abstecken.',
        'Gleichmäßige Linie von der Achsel zum Saum zeichnen.',
        'Entlang der Linie nähen und erneut anprobieren.',
        'Nahtzugabe kürzen und die Kante mit Zickzack versäubern.',
        'Nähte nach hinten bügeln.',
      ],
    },
  },
  {
    id: 'button_move',
    title: { en: 'Move or sew on a button', de: 'Knopf versetzen oder annähen' },
    videos: {
      en: { youtubeId: 'Du6gq3ks0SQ', title: 'How to Sew a Button - for Absolute BEGINNERS', channel: 'Treasurie', durationMin: 5 },
      de: { youtubeId: 'YhyD_Rfp854', title: 'So nähst du deinen Knopf von Hand an 🧵', channel: 'Stoffe Hemmers', durationMin: 3 },
    },
    difficulty: 'easy',
    minutes: 10,
    tools: {
      en: ['Needle', 'Thread', 'Small scissors', 'Pin or toothpick', 'Chalk'],
      de: ['Nadel', 'Garn', 'Kleine Schere', 'Stecknadel oder Zahnstocher', 'Kreide'],
    },
    steps: {
      en: [
        'If moving it, snip the old button off carefully.',
        'Close the garment and mark the new button spot.',
        'Knot a doubled thread and push it through the mark.',
        'Sew through the holes several times over a pin.',
        'Remove the pin and wrap the thread under the button.',
        'Knot the thread on the back and cut it.',
      ],
      de: [
        'Zum Versetzen den alten Knopf vorsichtig abschneiden.',
        'Kleidungsstück schließen und die neue Knopfstelle markieren.',
        'Doppelten Faden verknoten und durch die Markierung stechen.',
        'Mehrmals über einer Stecknadel durch die Löcher nähen.',
        'Nadel entfernen und Faden unter dem Knopf umwickeln.',
        'Faden hinten verknoten und abschneiden.',
      ],
    },
  },
];
