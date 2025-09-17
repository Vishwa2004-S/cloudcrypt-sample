from PIL import Image
import numpy as np

def generate_noise_image(size=(100, 100)):
    noise = np.random.randint(0, 256, size + (3,), dtype=np.uint8)
    return Image.fromarray(noise, 'RGB')