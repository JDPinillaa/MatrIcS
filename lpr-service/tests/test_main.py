import unittest
from types import SimpleNamespace

from app.main import _compute_ocr_confidence, extract_plate_from_alpr


class TestLprExtraction(unittest.TestCase):
    def test_extracts_valid_car_plate(self):
        fake = [SimpleNamespace(ocr=SimpleNamespace(text="ABC-123", confidence=[0.99] * 6))]
        plate, conf = extract_plate_from_alpr(fake)
        self.assertEqual(plate, "ABC123")
        self.assertEqual(conf, 99.0)

    def test_extracts_modern_and_old_moto_plates(self):
        modern = [SimpleNamespace(ocr=SimpleNamespace(text="ZAG67F", confidence=0.98))]
        old = [SimpleNamespace(ocr=SimpleNamespace(text="MNP78", confidence=0.91))]
        self.assertEqual(extract_plate_from_alpr(modern), ("ZAG67F", 98.0))
        self.assertEqual(extract_plate_from_alpr(old), ("MNP78", 91.0))

    def test_returns_none_when_no_valid_colombian_plate(self):
        noise = [SimpleNamespace(ocr=SimpleNamespace(text="COLOMBIA", confidence=0.99))]
        self.assertEqual(extract_plate_from_alpr(noise), (None, 0.0))

    def test_confidence_uses_minimum_character_score(self):
        self.assertEqual(_compute_ocr_confidence("ABC123", [0.99, 0.98, 0.65, 0.99, 0.99, 0.99]), 65.0)


if __name__ == "__main__":
    unittest.main()
