import generateUUID from './generateUUID.js'

const addTransition = (mediaItems, capcutData, idMap) => {
  mediaItems.forEach((item, index) => {
        if (item.transition && item.transition.name !== 'Cut' && index < mediaItems.length - 1) {
            const transitionId = generateUUID();
            
            // Sử dụng tất cả thông tin transition đã lưu trữ
            const transition = item.transition;
            
            if (transition && transition.effect_id) {
                capcutData.materials.transitions.push({
                    id: transitionId,
                    effect_id: transition.effect_id,
                    duration: transition.duration,
                    name: transition.name,
                    is_overlap: transition.is_overlap,
                    path: transition.path,
                    platform: transition.platform,
                    category_id: transition.category_id,
                    category_name: transition.category_name,
                    resource_id: transition.resource_id,
                    source_platform: transition.source_platform,
                    third_resource_id: transition.effect_id,
                    request_id: transition.request_id,
                    type: "transition"
                });
                idMap.transitions.push(transitionId);
            } else {
                idMap.transitions.push(null);
            }
        } else {
            idMap.transitions.push(null);
        }
    });
}

export default addTransition
