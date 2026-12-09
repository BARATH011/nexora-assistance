function normalizeValue(value) {
    if (value === null || value === undefined) return '';
    if (value instanceof Date) return value.toISOString().split('T')[0];
    return String(value).trim();
}

function formatValue(value) {
    if (value === null || value === undefined || value === '') return 'empty';
    const valueString = String(value).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(valueString)) {
        const [year, month, day] = valueString.split('-');
        return `${day}-${month}-${year}`;
    }
    return valueString;
}

function isEqual(oldValue, newValue, numeric = false) {
    if (numeric) {
        const oldNumber = oldValue === '' ? 0 : Number(oldValue);
        const newNumber = newValue === '' ? 0 : Number(newValue);
        return oldNumber === newNumber;
    }
    return normalizeValue(oldValue) === normalizeValue(newValue);
}

async function compareDocumentChanges(oldParent, oldItems, newParent, newItems, config = {}) {
    const changes = [];

    for (const field of config.parentFields || []) {
        const oldValue = oldParent?.[field.field];
        const newValue = newParent?.[field.field];
        const oldDisplay = field.oldDisplay ? await field.oldDisplay(oldValue, oldParent) : oldValue;
        const newDisplay = field.newDisplay ? await field.newDisplay(newValue, newParent) : newValue;

        if (!isEqual(oldValue, newValue, field.numeric)) {
            changes.push(`${field.label} changed from ${formatValue(oldDisplay)} to ${formatValue(newDisplay)}`);
        }
    }

    const oldItemMap = new Map();

    (oldItems || []).forEach(item => {
        if (item.id !== null && item.id !== undefined && item.id !== '') {
            oldItemMap.set(String(item.id), item);
        }
    });

    for (const newItem of newItems || []) {
        if (newItem.is_deleted) continue;
        if (!newItem.id && !newItem.item_id && !newItem.item_no) continue;

        const itemId = newItem.id !== null && newItem.id !== undefined && newItem.id !== ''
            ? String(newItem.id)
            : null;

        if (!itemId || !oldItemMap.has(itemId)) {
            const itemLabel = newItem.item_no || newItem.item_id || 'Unknown Item';
            changes.push(`Item ${itemLabel} added`);
            continue;
        }

        const oldItem = oldItemMap.get(itemId);
        const itemLabel = newItem.item_no || oldItem.item_no || newItem.item_id || oldItem.item_id || itemId;

        for (const field of config.itemFields || []) {
            const oldValue = oldItem?.[field.field];
            const newValue = newItem?.[field.field];
            const oldDisplay = field.oldDisplay ? await field.oldDisplay(oldValue, oldItem) : oldValue;
            const newDisplay = field.newDisplay ? await field.newDisplay(newValue, newItem) : newValue;

            if (!isEqual(oldValue, newValue, field.numeric)) {
                changes.push(`Item ${itemLabel} - ${field.label} changed from ${formatValue(oldDisplay)} to ${formatValue(newDisplay)}`);
            }
        }
    }

    for (const itemId of config.deletedItemIds || []) {
        const oldItem = oldItemMap.get(String(itemId));
        if (oldItem) {
            const itemLabel = oldItem.item_no || oldItem.item_id || itemId;
            changes.push(`Item ${itemLabel} deleted`);
        }
    }

    return changes;
}

const getISTDate = () => {
    const now = new Date();
    const istString = now.toLocaleString('en-US', {
        timeZone: 'Asia/Kolkata'
    });

    const ist = new Date(istString);

    return new Date(Date.UTC(
        ist.getFullYear(),
        ist.getMonth(),
        ist.getDate(),
        ist.getHours(),
        ist.getMinutes(),
        ist.getSeconds(),
        ist.getMilliseconds()
    ));
};

module.exports = {
    compareDocumentChanges,
    getISTDate
};