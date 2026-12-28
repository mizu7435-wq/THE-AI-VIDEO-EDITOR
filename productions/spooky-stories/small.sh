# bash small.sh <episode> 222k : a 540p copy under 7 MB for Drive and phones (bitrate = 6.6 MB * 8 / seconds - 52k)
set -e; ep=$1; br=$2
ffmpeg -v error -y -f concat -safe 0 -i cache/parts.txt -vf scale=540:-2 -c:v libx264 -preset ultrafast -crf 10 /tmp/s540.mp4
ffmpeg -v error -y -i /tmp/s540.mp4 -c:v libx264 -preset medium -b:v $br -pass 1 -passlogfile /tmp/p2 -an -f null -
ffmpeg -v error -y -i /tmp/s540.mp4 -i cache/$ep-mix.wav -map 0:v -map 1:a -c:v libx264 -preset medium -b:v $br -pass 2 -passlogfile /tmp/p2 -pix_fmt yuv420p -af "aformat=channel_layouts=mono,volume=-1dB,alimiter=limit=0.6:level=false,lowpass=f=12000" -c:a aac -b:a 52k -ac 1 -shortest -movflags +faststart out/$ep-small.mp4
