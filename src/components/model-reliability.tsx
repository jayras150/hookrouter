type Log = { statusCode: number; createdAt: string | Date };

export function ModelReliability({ logs, days = 30 }: { logs: Log[]; days?: number }) {
  const now = Date.now();
  const buckets = Array.from({ length: days }, (_, index) => {
    const start = now - (days - index) * 86400000;
    const end = start + 86400000;
    const entries = logs.filter((log) => {
      const time = new Date(log.createdAt).getTime();
      return time >= start && time < end;
    });
    const hasError = entries.some((entry) => entry.statusCode >= 400);
    return {
      className: hasError ? "bg-money" : "bg-positive",
      label: hasError ? "Ada error pada hari ini" : entries.length ? "Request sukses" : "Belum ada request; baseline 100%",
    };
  });
  const errorBuckets = buckets.filter((bucket) => bucket.className === "bg-money").length;
  const rate = ((days - errorBuckets) / days) * 100;

  return (
    <div className="model-uptime col-span-2 mt-3">
      <strong><span>Reliability · {days} hari</span><span>{rate.toFixed(1)}%</span></strong>
      <div className="reliability-ticks">
        {buckets.map((bucket, index) => <span key={index} className={bucket.className} style={{ "--bucket-index": index } as React.CSSProperties} title={bucket.label} />)}
      </div>
      <small>{errorBuckets === 0 ? "Baseline 100%; reliability turun jika request user mengalami error." : `${errorBuckets} dari ${days} bucket mengalami error user.`}</small>
    </div>
  );
}