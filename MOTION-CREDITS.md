# 落日海湾 6.1 动作素材

动作来自 [Carnegie Mellon University Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/)，采集由 NSF EIA-0196217 支持。使用 Bruce Hahne 的 [cgspeed BVH 转换版](https://sites.google.com/a/cgspeed.com/cgspeed/motion-capture/cmu-bvh-conversion)，通过 [una-dinosauria/cmu-mocap 镜像](https://github.com/una-dinosauria/cmu-mocap) 取得。游戏仅包含适配角色比例、坐标、步态和关节的衍生数据。片段编号与来源如下。

|动作|片段|源帧范围，从 0 计|
|---|---|---|
|走|[16_15](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/016/16_15.bvh)|136–274|
|跑|[09_11](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/009/09_11.bvh)|9–102|
|原地起跳|[16_02](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/016/16_02.bvh)|169–333|
|前跳|[16_10](https://github.com/una-dinosauria/cmu-mocap/blob/master/data/016/16_10.bvh)|235–390|

构建和游玩可直接使用 motion61.js，无需下载源动作。若需重新提取，将上表四个 BVH 文件放入 work/mocap/，保留原文件名。安装 Python 和 NumPy，运行 `python work/capture61.py`，再运行 `node work/build.cjs`。

capture61.py 对各帧骨骼做正向运动学计算，提取髋和肩、手臂方向、足踝轨迹及鞋面角度，消除根位移和循环接缝。走跑按实际移动距离调节频率。跳跃按实时垂直速度混合两段动作，碰撞决定落地时刻。游戏运行时还会计算支撑脚锁定、转身换脚、持枪时的双臂握持以及角色对路缘高度的适应。

