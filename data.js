const examples = [
  [27,'McWay Falls','Big Sur, CA','18T18:42','Coastal','Golden hour','The trail overlooks a sheltered cove. Shoot west just before sunset.',true],
  [5,'Redwood Grove','Mill Valley, CA','17T08:15','Forest','Soft light','Try the bend in the trail before the morning crowds.'],
  [18,'Monument Valley','Oljato, UT','15T16:30','Desert','Direct sun','Wide view of the sandstone formations from the valley road.',true],
  [9,'Battery Spencer','Sausalito, CA','14T07:20','Urban','Morning','Bring a long lens for the bridge towers.'],
  [22,'Moraine Lake','Banff, AB','12T05:48','Mountains','Blue hour','Still water and clean reflections at dawn.'],
  [4,'Sonoma Hills','Sonoma, CA','10T18:05','Meadow','Golden hour','Low light across the grassy ridge.',true],
  [1,'Valley of Fire','Overton, NV','08T17:20','Desert','Soft light','Strong leading lines down the road.'],
  [10,'Alpine Trail','Mount Rainier, WA','06T06:35','Forest','Morning','Pines frame the mountain.'],
  [6,'Pacific Swell','Santa Cruz, CA','03T19:10','Coastal','Blue hour','Use a fast shutter for the wave crests.']
]
export const samples = examples.map(([id,title,location,date,scene,light,notes,saved=false])=>({
  id,title,location,date:'2026-05-'+date,tags:[scene,light],notes,saved,photo:`/${id}.webp`,sample:true
}))
