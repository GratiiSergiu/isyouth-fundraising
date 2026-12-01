const assert = require('node:assert/strict');
const test = require('node:test');
const {
    canShowGallery,
    getGalleryIndex,
    getSwipeDirection,
    maxGalleryImages,
    moveGalleryImage,
    normalizeGallery,
    sortGalleryChronologically,
    validateProjectImageUrl,
    validateImgixUrl,
    validateUploadFile,
    buildGitHubContentsUrl,
    buildGitHubPagesUrl
} = require('../project-gallery.js');

const image = {
    id: 'photo-1',
    url: 'https://isyouth.imgix.net/project/photo-1.webp?auto=format',
    label: 'Înainte',
    date: '2026-01-15',
    order: 0
};

test('accepts only HTTPS image URLs on Imgix subdomains', () => {
    assert.equal(
        validateImgixUrl('https://isyouth.imgix.net/project/photo-1.webp?auto=format'),
        'https://isyouth.imgix.net/project/photo-1.webp?auto=format'
    );
    assert.throws(() => validateImgixUrl('http://isyouth.imgix.net/photo.webp'), /HTTPS/);
    assert.throws(() => validateImgixUrl('https://images.unsplash.com/photo.webp'), /\*\.imgix\.net/);
    assert.throws(() => validateImgixUrl('javascript:alert(1)'), /HTTPS/);
    assert.throws(() => validateImgixUrl('data:image/png;base64,AAAA'), /HTTPS/);
    assert.throws(() => validateImgixUrl('https://isyouth.imgix.net@evil.example/photo.webp'), /\*\.imgix\.net/);
    assert.throws(() => validateImgixUrl('https://isyouth.imgix.net:8443/photo.webp'), /\*\.imgix\.net/);
});

test('accepts GitHub Pages URLs for uploaded gallery photos', () => {
    assert.equal(
        validateProjectImageUrl('https://gratiisergiu.github.io/isyouth-fundraising/assets/project-galleries/a/photo.webp'),
        'https://gratiisergiu.github.io/isyouth-fundraising/assets/project-galleries/a/photo.webp'
    );
    assert.equal(
        validateProjectImageUrl('https://raw.githubusercontent.com/GratiiSergiu/isyouth-fundraising/main/assets/project/photo.webp'),
        'https://raw.githubusercontent.com/GratiiSergiu/isyouth-fundraising/main/assets/project/photo.webp'
    );
    assert.throws(() => validateProjectImageUrl('https://outside.example/photo.webp'), /GitHub/);
});

test('validates local uploads and builds public GitHub asset URLs', () => {
    assert.doesNotThrow(() => validateUploadFile({ type: 'image/png', size: 1024 }));
    assert.throws(() => validateUploadFile({ type: 'text/plain', size: 1024 }), /JPEG.*PNG.*WebP.*GIF/);
    assert.throws(() => validateUploadFile({ type: 'image/png', size: 11 * 1024 * 1024 }), /10 MB/);
    assert.equal(
        buildGitHubContentsUrl('GratiiSergiu', 'isyouth-fundraising', 'assets/project-images/a/photo 1.webp'),
        'https://api.github.com/repos/GratiiSergiu/isyouth-fundraising/contents/assets/project-images/a/photo%201.webp'
    );
    assert.equal(
        buildGitHubPagesUrl('GratiiSergiu', 'isyouth-fundraising', 'assets/project-images/a/photo.webp'),
        'https://gratiisergiu.github.io/isyouth-fundraising/assets/project-images/a/photo.webp'
    );
});

test('normalizes optional labels and dates while enforcing gallery shape', () => {
    assert.deepEqual(normalizeGallery([image]), [image]);
    assert.deepEqual(normalizeGallery([{ ...image, storagePath: 'project-galleries/legacy/photo.webp' }]), [{
        ...image,
        storagePath: 'project-galleries/legacy/photo.webp'
    }]);
    assert.deepEqual(normalizeGallery([{ ...image, label: undefined, date: undefined }]), [{
        ...image,
        label: '',
        date: '',
        order: 0
    }]);
    assert.throws(() => normalizeGallery([{ ...image, date: '2026-02-30' }]), /data.*invalidă/i);
    assert.throws(() => normalizeGallery([{ ...image, order: maxGalleryImages }]), /ordinea.*invalidă/i);
    assert.throws(() => normalizeGallery([{ ...image, url: 'https://outside.example/photo.webp' }]), /Imgix.*GitHub/i);
    assert.deepEqual(normalizeGallery([{
        ...image,
        url: 'https://gratiisergiu.github.io/isyouth-fundraising/assets/project-galleries/a/photo.webp'
    }])[0].url, 'https://gratiisergiu.github.io/isyouth-fundraising/assets/project-galleries/a/photo.webp');
    assert.throws(() => normalizeGallery(Array(maxGalleryImages + 1).fill(image)), /12/);
});

test('only opted-in completed projects with photos expose a gallery', () => {
    assert.equal(canShowGallery({ status: 'completed', galleryEnabled: true, gallery: [image] }), true);
    assert.equal(canShowGallery({ status: 'active', galleryEnabled: true, gallery: [image] }), false);
    assert.equal(canShowGallery({ status: 'completed', galleryEnabled: false, gallery: [image] }), false);
    assert.equal(canShowGallery({ status: 'completed', galleryEnabled: true, gallery: [] }), false);
});

test('sorts legacy dated photos chronologically and leaves undated photos last', () => {
    const sorted = sortGalleryChronologically([
        { ...image, id: 'later', order: undefined, date: '2026-03-01' },
        { ...image, id: 'undated', order: undefined, date: '' },
        { ...image, id: 'earlier', order: undefined, date: '2026-01-01' }
    ]);

    assert.deepEqual(sorted.map(photo => photo.id), ['earlier', 'later', 'undated']);
});

test('uses saved manual order and updates it when moving a photo', () => {
    const gallery = [
        { ...image, id: 'first', order: 0 },
        { ...image, id: 'second', order: 1 }
    ];
    const reordered = moveGalleryImage(gallery, 1, -1);

    assert.deepEqual(reordered.map(photo => [photo.id, photo.order]), [['second', 0], ['first', 1]]);
    assert.deepEqual(sortGalleryChronologically(reordered).map(photo => photo.id), ['second', 'first']);
    assert.deepEqual(gallery.map(photo => photo.id), ['first', 'second']);
});

test('navigates gallery slides in either direction and wraps at both ends', () => {
    assert.equal(getGalleryIndex(0, -1, 5), 4);
    assert.equal(getGalleryIndex(4, 1, 5), 0);
    assert.equal(getGalleryIndex(2, 1, 5), 3);
    assert.throws(() => getGalleryIndex(0, 1, 0), RangeError);
});

test('recognizes decisive horizontal swipes while ignoring taps and vertical gestures', () => {
    assert.equal(getSwipeDirection(120, 20, 60, 24), 1);
    assert.equal(getSwipeDirection(60, 20, 120, 24), -1);
    assert.equal(getSwipeDirection(100, 20, 75, 22), 0);
    assert.equal(getSwipeDirection(100, 20, 70, 90), 0);
    assert.equal(getSwipeDirection(0, 0, Infinity, 0), 0);
});
