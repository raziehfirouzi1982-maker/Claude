cd "$1"   # پوشهٔ کار: finc/ فریم‌های نهایی، aud4/mix.wav میکس؛ خروجی film.mp4
A="-v error -y -framerate 30 -start_number 0 -i finc/%04d.jpg"
V="-frames:v 1608 -vf scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p -c:v libx264 -preset slow -profile:v high -b:v 5200k -maxrate 9000k -bufsize 12000k -colorspace bt709 -color_primaries bt709 -color_trc bt709 -g 60 -passlogfile x264p"
ffmpeg $A $V -pass 1 -an -f null /dev/null && ffmpeg $A -i aud4/mix.wav $V -pass 2 -c:a aac -b:a 192k -ar 48000 -t 53.6 -movflags +faststart film.mp4 && ls -l film.mp4
