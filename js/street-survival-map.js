const CITY_MAP_SIZE = [780,440];

function drawCityMap(canvas,route) {
  const ctx=canvas.getContext('2d');
  const [width,height]=CITY_MAP_SIZE;
  canvas.width=width*2;
  canvas.height=height*2;
  ctx.scale(2,2);
  ctx.fillStyle='#e9e7d9';
  ctx.fillRect(0,0,width,height);

  function path(points,color,lineWidth) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    points.slice(1).forEach(point=>ctx.lineTo(...point));
    ctx.strokeStyle=color;
    ctx.lineWidth=lineWidth;
    ctx.lineJoin='round';
    ctx.lineCap='round';
    ctx.stroke();
  }
  function blocks(x,y,columns,rows,cellWidth,cellHeight,fill) {
    ctx.fillStyle=fill;
    for(let column=0;column<columns;column++){
      for(let row=0;row<rows;row++){
        ctx.fillRect(x+column*cellWidth,y+row*cellHeight,cellWidth-5-(row%3),cellHeight-6);
      }
    }
  }

  blocks(25,28,4,7,25,19,'#dddeca');
  blocks(160,27,7,7,30,20,'#d8d8ca');
  blocks(181,174,7,2,29,14,'#dcdac9');
  blocks(20,273,7,9,26,17,'#dce0c9');
  blocks(238,275,10,8,25,20,'#ded9c7');
  blocks(552,257,12,11,20,15,'#d8d5c7');
  blocks(620,22,9,11,18,16,'#ded9cb');
  blocks(450,26,7,2,21,15,'#d6ddc6');

  ctx.fillStyle='#c7d6b5';
  ctx.beginPath();
  ctx.ellipse(521,134,100,74,-0.22,0,Math.PI*2);
  ctx.fill();
  path([[459,154],[479,103],[525,86],[567,104],[584,128],[558,164],[512,173],[459,154]],'#f2eed5',4);
  ctx.fillStyle='#a8bf9f';
  for(let i=0;i<23;i++){
    const x=454+(i*43)%128, y=94+(i*29)%69;
    ctx.beginPath();
    ctx.arc(x,y,3+(i%3),0,Math.PI*2);
    ctx.fill();
  }

  ctx.beginPath();
  ctx.moveTo(-35,223);
  ctx.bezierCurveTo(90,244,134,201,237,219);
  ctx.bezierCurveTo(365,242,390,196,490,222);
  ctx.bezierCurveTo(587,247,638,184,813,213);
  ctx.strokeStyle='#94b9ba';
  ctx.lineWidth=29;
  ctx.stroke();

  const minorRoads=[
    [[12,81],[112,87],[175,76],[250,82],[327,65],[421,66],[465,80]],
    [[7,150],[118,146],[220,151],[320,169],[388,168],[450,161]],
    [[12,365],[87,364],[152,376],[221,355],[333,349],[405,393],[510,390],[661,375],[779,382]],
    [[59,264],[59,376],[78,438]],[[198,270],[209,346],[201,435]],
    [[273,268],[281,314],[271,391],[289,439]],[[349,330],[333,392],[343,440]],
    [[499,272],[494,331],[530,393],[529,440]],[[574,263],[575,436]],
    [[550,278],[650,280],[767,268]],[[590,355],[682,353],[779,347]],
    [[694,244],[696,348],[697,440]],[[742,236],[747,349],[731,441]],
    [[622,39],[698,67],[768,65]],[[634,105],[688,126],[782,114]],
    [[670,23],[667,150],[700,185]],[[724,23],[734,173]]
  ];
  minorRoads.forEach(points=>path(points,'#f8f6ea',4));
  for(const [from,to,waypoints] of CITY_ROADS){
    const points=[CITY[from].point,...waypoints,CITY[to].point];
    path(points,'#bbaeb3',12);
    path(points,'#fff7db',8);
    path(points,'#cab477',1.5);
  }
  ctx.setLineDash([5,5]);
  for(let index=1;index<route.length;index++){
    const a=route[index-1],b=route[index];
    const [from,to,waypoints]=CITY_ROADS.find(road=>(road[0]===a&&road[1]===b)||(road[0]===b&&road[1]===a));
    path([CITY[from].point,...waypoints,CITY[to].point],'#45745f',3);
  }
  ctx.setLineDash([]);

  ctx.fillStyle='#5d756f';
  ctx.font='15px "Microsoft YaHei", sans-serif';
  ctx.save();
  ctx.translate(740,209);
  ctx.rotate(-0.09);
  ctx.fillText('沿江河道',-77,0);
  ctx.restore();
  path([[39,53],[39,24],[33,34]],'#647570',2);
  ctx.fillText('北',49,37);
}
