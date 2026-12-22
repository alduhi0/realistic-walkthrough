"""THE BUILDING. Replace everything below with your own plan; this small two-storey house only shows every feature once.
Metres. x runs left to right, y from the back toward the street, heights from each floor. Levels and names: ../project.json"""
from scene import *
from outside import *
CT='carpet'
# =================================================== rooms: level, name, rectangle (x0,y0,x1,y1) or list of points
room(0,'hall',(0,0,9,9),title='Main hall',floor=CT,wains=True,tray=(2,2,7,7),kind='hall',color='#bcdccf',lamp=2.2)
room(0,'studio',(9,0,14,9),title='Studio',wains=True,color='#f5e3c0')
room(0,'corridor',(0,9,14,11.4),title='Corridor',h=2.8)
room(0,'lobby',(0,11.4,4,14),title='Entrance',h=2.8,wains=True)
room(0,'landing',(12,11.4,14,14),title='Stair lobby',h=2.8)
room(1,'library',(0,0,14,9),title='Library',floor=CT,wains=True,tray=(4,2,10,7),kind='hall',color='#cfdff5',lamp=2.2)
room(1,'corridor',(0,9,14,11.4),title='Corridor',h=2.8)
room(1,'office',(0,11.4,4,14),title='Office',h=2.8)
room(1,'landing',(12,11.4,14,14),title='Stair lobby',h=2.8)
stair('stair',6,11.4,12,14,'+x',0,1,title='Stair')          # you enter it from its +x side
lift('lift',4,11.4,6,14,'-y',[0,1],title='Lift')            # its door is on the -y side
# =================================================== walls. H = along x at y, V = along y at x. op(centre,width,kind) is a door, win(centre,width,sill,top) a window
OUT=.3
for f in (0,1):
    H(f,0,0,14,[win(2,1.8,.9,2.5),win(5,1.8,.9,2.5),win(7.6,1.2,.9,2.5),win(11.5,2.2,.9,2.5)],t=OUT)
    V(f,0,0,14,[awin(3,1.4,.6,1.7,2.6),awin(6,1.4,.6,1.7,2.6)],t=OUT); V(f,14,0,14,[win(4.5,2,.9,2.5),win(12.7,1.2,.9,2.4)],t=OUT)
    H(f,9,0,14,[op(4.5,1.5),op(11.5,1.0,'single')] if f==0 else [op(7,1.5)])
    H(f,11.4,0,14,[op(2,1.6,'open',2.4) if f==0 else op(2,1.0,'single'),op(5,1.1,'slide',2.1,case='steel'),op(13,1.4,'open',2.4)])
    V(f,4,11.4,14); V(f,6,11.4,14); V(f,12,11.4,14,[op(12.7,1.2,'single')])
V(0,9,0,9)
H(0,14,0,14,[op(2,1.6,swing=-1)],t=OUT); H(1,14,0,14,[win(2,1.6,.9,2.5)],t=OUT)
finish(facade='stucco')
# =================================================== outside
street(14,-9,23)
box(S,L,7,14.18,FH-.1,14.36,.07,.2)        # band between the storeys
tree(-4,17,1.); lamp(8,17.2)
for x in (2,11): sconce(S,x+1.5,14.15,2.5,(0,1),130)
sign(S,'name',(6.5,14.17,3.0),reads((0,1)),2.6,.48,back=False)
# =================================================== furniture and lamps
G,F1=u_(0),u_(1); Z1=FH
ring(G,4.5,4.5,2.35,1.2,FH-.2,190); ring(F1,7,4.5,Z1+2.35,1.2,Z1+FH-.2,220)
for u,Z,xs in ((G,0,(1,8)),(F1,Z1,(1.4,12.6))):
    for x in xs:
        for y in (1.2,4.5,7.8): down(u,x,y,Z+3.0,14)
for y in (2.2,6.6): sconce(G,8.93,y,2.0,(-1,0)); sconce(F1,13.85,y+.0 if y<3 else 7.2,Z1+2.0,(-1,0))
for f,u in ((0,G),(1,F1)):
    for x in (1.5,5,8.5,12.5): line(u,x,10.2,f*FH+2.8,1.2,'x',40)
    line(u,2,12.7,f*FH+2.8,1.6,'x',55); line(u,13,12.7,f*FH+2.8,1.2,'y',36)
for y in (3,6): line(G,11.5,y,3.0,1.6,'x',70)
for x in (10.5,12.5): desk(G,0,x,3.2); desk(G,0,x,5.6)
bookcase(G,0,6.8,8.75,math.pi,1.7); bookcase(G,0,2.2,8.75,math.pi,1.7)
for x in (2,4,10,12): bookcase(F1,1,x,8.75,math.pi,1.7,1.3,3)
shoes(G,0,.4,10.2,-math.pi/2,1.6); bench(G,0,9.5,9.35,0,1.4); plant(G,0,13.5,9.5); plant(F1,1,.6,9.5); plant(G,0,.6,13.4,.9)
desk(F1,1,2,13); bench(F1,1,7,11.05,0,1.4)
sign(G,'hall',(4.5,9.08,2.45),reads((0,1)),.95,.2); sign(F1,'library',(7,9.08,Z1+2.45),reads((0,1)),.95,.2); sign(G,'exit',(2,13.82,2.4),reads((0,-1)),.42,.21); sign(G,'stair',(12.09,12.7,2.45),reads((1,0)),.7,.15)
