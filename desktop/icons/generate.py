from PIL import Image,ImageDraw
from pathlib import Path
out=Path(__file__).parent
# Original Cararenato identity: angular open C; Studio adds drafting/voxel mark.
for name in ['app','studio']:
    im=Image.new('RGBA',(1024,1024));d=ImageDraw.Draw(im)
    d.rounded_rectangle((30,30,994,994),radius=205,fill='#10192c')
    palette=('#746cff','#3f6df4') if name=='app' else ('#58e5cd','#168d91')
    d.rounded_rectangle((65,65,959,959),radius=174,fill=palette[1])
    d.polygon([(65,390),(390,65),(785,65),(65,785)],fill=palette[0])
    # White geometric C, distinctive angled opening.
    d.polygon([(393,238),(729,238),(828,382),(628,382),(573,326),(455,326),(318,512),(455,698),(573,698),(628,642),(828,642),(729,786),(393,786),(187,512)],fill='#ffffff')
    if name=='studio':
        d.rounded_rectangle((677,668,930,921),radius=54,fill='#112c35')
        d.polygon([(803,704),(890,754),(803,803),(716,754)],fill='#aaf9ef')
        d.polygon([(716,754),(803,803),(803,900),(716,850)],fill='#45c1b3')
        d.polygon([(803,803),(890,754),(890,850),(803,900)],fill='#218a95')
    im.resize((256,256),Image.Resampling.LANCZOS).save(out/(name+'.ico'),sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])
    im.resize((128,128),Image.Resampling.LANCZOS).save(out/(name+'.png'))
