from flask import Flask, request, jsonify
from flask_cors import CORS
import pyembroidery
import io

app = Flask(__name__)
CORS(
    app,
    resources={
        r"/*": {
            "origins": "*",
            "methods": ["GET", "POST", "OPTIONS"],
        }
    },
)


def _serialize_stitches(pattern_stitches):
    stitches = []
    color_blocks = []
    current_block = []
    current_block_has_stitch = False

    for x, y, cmd in pattern_stitches:
        stitch = {'x': x, 'y': y, 'cmd': cmd}
        stitches.append(stitch)

        # Color change detection for DST:
        # - cmd & 8 (STOP bit) = explicit color change/stop
        # - cmd == 5 (STITCH + TRIM) = color change marker used by DST encoders
        # - cmd == 13 (STITCH + TRIM + STOP) = combined color change
        is_color_change = bool(cmd & 8) or (cmd == 5) or (cmd == 13)

        if is_color_change:
            if current_block_has_stitch:
                color_blocks.append(current_block)
            current_block = []
            current_block_has_stitch = False
            continue

        current_block.append(stitch)
        if (cmd & pyembroidery.COMMAND_MASK) == pyembroidery.STITCH:
            current_block_has_stitch = True

    if current_block_has_stitch:
        color_blocks.append(current_block)

    color_changes = max(len(color_blocks) - 1, 0)
    return stitches, color_blocks, color_changes


@app.route('/', methods=['GET'])
def home():
    return jsonify({'message': 'DST Parser API is running 🧵'})


@app.route('/parse-dst', methods=['POST', 'OPTIONS'])
def parse_dst():
    if request.method == 'OPTIONS':
        return '', 204

    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file uploaded'}), 400

        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No selected file'}), 400

        if not file.filename.lower().endswith('.dst'):
            return jsonify({'error': 'Only .dst files are allowed'}), 400

        file_bytes = file.read()
        pattern = pyembroidery.read_dst(io.BytesIO(file_bytes))

        if not pattern:
            return jsonify({'error': 'Failed to parse DST file'}), 400

        stitches, color_blocks, color_changes = _serialize_stitches(
            pattern.stitches
        )

        bounds = pattern.bounds()
        width = (bounds[2] - bounds[0]) / 10 if bounds else 0
        height = (bounds[3] - bounds[1]) / 10 if bounds else 0

        return jsonify({
            'success': True,
            'stitches': stitches,
            'colorBlocks': color_blocks,
            'stitch_count': len(stitches),
            'color_changes': color_changes,
            'width': round(width, 2),
            'height': round(height, 2),
            'bounds': {
                'minX': bounds[0] if bounds else 0,
                'minY': bounds[1] if bounds else 0,
                'maxX': bounds[2] if bounds else 0,
                'maxY': bounds[3] if bounds else 0
            }
        })

    except Exception as e:
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=True)