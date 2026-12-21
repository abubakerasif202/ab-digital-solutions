# Lighting

The key above reception was reduced from 24 to 13 after the first pass washed out the mark. The existing half-float 384 × 512 RoomEnvironment reflection texture, warm practicals and contact shadows remain in use. The sky and water now share cooler dusk colours. View options now recolours the dome and water in place for day, golden hour, blue hour and night. It also changes the sun and ambient level. Skyline windows and haze remain authored for dusk. No full-building lightmap was produced.

The Cycles diagnostic uses a warm and cool area pair and a diffuse pass with colour disabled. The front strips have individual UV columns with gutters. The lightmap is intentionally separate from the web mesh. Do not multiply it into the existing dynamic lighting without comparing exposure and checking seams. The four-sample atlas is noisy.
