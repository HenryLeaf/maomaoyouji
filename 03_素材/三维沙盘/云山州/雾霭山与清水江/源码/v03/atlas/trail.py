"""South route: northing grows uphill. Coordinates and elevations are metres."""
import numpy as np
from scipy.spatial import Delaunay, cKDTree
from scipy.ndimage import gaussian_filter1d
# Build in uphill order. Each leg has its own endpoint level.
LEGS=[
 (43.5, 840, [(0,186),(0,218),(44,267),(112,293),(126,324),(85,350),
 (-42,372),(-81,418),(-147,441),(-159,470),(-117,511),(36,529),(173,584),
 (192,613),(176,648),(93,658),(-36,653),(-152,688),(-174,727),(-98,764),
 (46,758),(149,796),(169,835),(106,862),(-22,879),(-164,863),(-212,910),
 (-92,972),(49,985),(138,1023),(173,1067),(94,1114),(-22,1117),(-154,1088),
 (-201,1144),(-149,1186),(134,1224),(200,1261),(178,1290),(48,1315),
 (-78,1312),(-179,1356),(-115,1405),(125,1423),(143,1465),(78,1486),(0,1540)]),
 (840,1355,[(0,1540),(-68,1580),(-260,1595),(-311,1638),(-224,1692),(-70,1686),
 (130,1643),(266,1645),(311,1688),(242,1727),(58,1757),(-131,1760),
 (-225,1799),(-211,1839),(-143,1863),(91,1820),(256,1812),(325,1846),
 (279,1880),(75,1913),(-135,1940),(-172,1970),(-127,2001),(-51,2008),(-18,2040)]),
 (1355,1413,[(-18,2040),(-13,2064),(6,2092),(7,2117),(-8,2149),(-8,2181),(5,2209),(0,2240)]),
 (1413,1910,[(0,2240),(-43,2262),(-226,2301),(-268,2346),(-239,2373),(-101,2365),
 (51,2320),(214,2297),(307,2351),(206,2405),(45,2420),(-128,2466),
 (-284,2464),(-341,2510),(-291,2540),(-145,2563),(81,2516),(208,2514),
 (238,2558),(158,2598),(19,2625),(-138,2641),(-211,2687),(-162,2734),(-56,2760)])]

def make():
    result=[]; breaks=[0]
    for start,end,anchors in LEGS:
        a=np.array(anchors,float)
        # Round bends but leave the gate and lookout fixed.
        for _ in range(3):
            a=np.vstack([a[0],np.stack([.75*a[:-1]+.25*a[1:],.25*a[:-1]+.75*a[1:]],axis=1).reshape(-1,2),a[-1]])
        t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(a,axis=0),axis=1))]
        s=np.linspace(0,t[-1],int(t[-1]/1.6)+1)
        xy=np.array([np.interp(s,t,v) for v in a.T]).T
        v=np.diff(xy,axis=0); ds=np.linalg.norm(v,axis=1)
        direction=np.unwrap(np.arctan2(v[:,1],v[:,0]))
        curve=abs(np.gradient(gaussian_filter1d(direction,4)))
        # Keep the sharpest bends gently graded; ease in/out at landings.
        slope=np.clip(1.05-curve*7,.29,1)*np.clip(np.minimum(s[1:],s[-1]-s[:-1])/19,.09,1)
        if not result:slope[:12]=.25
        dz=ds*slope
        z=start+(end-start)*np.r_[0,dz.cumsum()]/dz.sum()
        leg=np.c_[xy,z]
        result.extend(leg[1:] if result else leg)
        breaks.append(len(result)-1)
        print('run %.1f, rise %.1f, steepest %.2f deg'%(ds.sum(),end-start,np.degrees(np.arctan(np.max(np.diff(z)/ds)))))
    return np.array(result),breaks

def shape(H,p):
    # Fit only the mountainside around the trail. Project onto the nearest segment.
    sub=H[585:1959,957:1444]
    j,i=np.indices(sub.shape)
    xy=np.stack([(i+957)*2-2400,4100-(j+585)*2],-1).reshape(-1,2)
    dist,k=cKDTree(p[:,:2]).query(xy)
    a=p[np.maximum(0,k-1)];b=p[np.minimum(len(p)-1,k+1)]
    delta=b-a
    t=np.clip(((xy-a[:,:2])*delta[:,:2]).sum(1)/(delta[:,:2]**2).sum(1),0,1)
    center=(a[:,2]+t*delta[:,2]).reshape(sub.shape)
    dist=dist.reshape(sub.shape)
    blend=lambda k:np.clip(k,0,1)**2*(3-2*np.clip(k,0,1))
    w=blend((88-dist)/73)*blend((1958-j-585)/11)
    # Smoothed correction over irregular slopes, precise bench at the footpath.
    from scipy.ndimage import gaussian_filter
    sub+=gaussian_filter(w*(center-sub),7)
    sub+=blend((14-dist)/11)*(center-sub)
    return H

def patch(H,p):
    # Insert two elevation-constrained shoulder lines into the base mesh.
    # Exact 8 m tile boundary coincides with the global mesh.
    xx,yy=np.meshgrid(np.arange(-400,401,8),np.arange(204,2853,8))
    pts=np.c_[xx.ravel(),yy.ravel()]
    mid=p[p[:,1]>205]
    pts=pts[cKDTree(mid[:,:2]).query(pts)[0]>3.2]
    z=H[(4100-pts[:,1])//2,(pts[:,0]+2400)//2]
    grad=np.gradient(mid[:,:2],axis=0);grad/=np.linalg.norm(grad,axis=1)[:,None]
    perp=np.c_[grad[:,1],-grad[:,0]]
    shoulder=np.vstack([np.c_[mid[:,:2]+r*perp,mid[:,2]] for r in [-1.7,0,1.7]])
    xyz=np.vstack([np.c_[pts,z],shoulder])
    tri=Delaunay(xyz[:,:2])
    test=np.vstack([mid[:,:2]+r*perp for r in [-.85,0,.85]])
    k=tri.find_simplex(test)
    assert (k>=0).all()
    A=tri.transform[k];uv=np.einsum('ijk,ik->ij',A[:,:2],test-A[:,2])
    dh=(np.c_[uv,1-uv.sum(1)]*xyz[tri.simplices[k],2]).sum(1)-np.tile(mid[:,2],3)
    print('max trail/terrain separation',np.max(abs(dh)))
    assert np.max(abs(dh))<.10
    with open('bench.bin','wb') as f:
        np.array([len(xyz)],'<u4').tofile(f)
        xyz.astype('<f4').tofile(f)
        tri.simplices.astype('<u4').tofile(f)
